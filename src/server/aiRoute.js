// src/server/aiRoute.js
import express from "express";
import { supabase } from "./supabaseClient.js";
// Nếu sau này bạn vẫn muốn dùng OpenAI cho câu trả lời “mượt” hơn thì có thể import OpenAI ở đây.
// Hiện tại để gọn & tránh quota, mình chỉ dùng Supabase.

const router = express.Router();

/**
 * Bắt “tầm giá” từ câu hỏi của user.
 * Ví dụ:
 *  - "dưới 2 triệu"  -> 2_000_000
 *  - "tầm 1tr5"       -> 1_500_000
 *  - "khoảng 800k"    -> 800_000
 *  - "2000000"        -> 2_000_000
 */
function extractBudgetVnd(text) {
  if (!text) return null;
  let lower = text.toLowerCase();

  // bỏ dấu . , ngăn cách số
  lower = lower.replace(/\./g, "").replace(/,/g, "");

  // dạng "2 triệu" / "2 tr"
  const mTrieu = lower.match(/(\d+)\s*(tr|triệu)/i);
  if (mTrieu) {
    const n = parseInt(mTrieu[1], 10);
    if (!isNaN(n)) return n * 1_000_000;
  }

  // dạng "1tr5", "1tr2" -> 1.5tr, 1.2tr
  const mTrieuLe = lower.match(/(\d+)tr(\d)/i);
  if (mTrieuLe) {
    const base = parseInt(mTrieuLe[1], 10);
    const decimal = parseInt(mTrieuLe[2], 10);
    if (!isNaN(base) && !isNaN(decimal)) {
      return base * 1_000_000 + decimal * 100_000;
    }
  }

  // dạng "800k", "500k"
  const mK = lower.match(/(\d+)\s*k/);
  if (mK) {
    const n = parseInt(mK[1], 10);
    if (!isNaN(n)) return n * 1_000;
  }

  // bắt số có từ 5–9 chữ số: 100000, 1500000, 2000000...
  const nums = lower.match(/\d{5,9}/g);
  if (nums && nums.length > 0) {
    const n = parseInt(nums[0], 10);
    if (!isNaN(n)) return n;
  }

  return null;
}

// Route chính: POST /api/ai/chat
router.post("/chat", async (req, res) => {
  try {
    const { message, query } = req.body || {};
    const textRaw =
      typeof message === "string" && message.trim()
        ? message.trim()
        : typeof query === "string" && query.trim()
        ? query.trim()
        : "";

    if (!textRaw) {
      return res.status(400).json({ error: "message is required" });
    }

    // 1) Bắt tầm giá từ câu hỏi
    const maxPrice = extractBudgetVnd(textRaw);

    // 2) Query sản phẩm từ Supabase
    let q = supabase
      .from("products")
      .select("id, name, price, brand, image_url")
      .order("created_at", { ascending: false })
      .limit(10);

    if (maxPrice) {
      q = q.lte("price", maxPrice);
    }

    const { data, error } = await q;

    if (error) {
      console.error("[AI] Lỗi Supabase:", error);
      return res
        .status(500)
        .json({ error: "Không lấy được danh sách sản phẩm." });
    }

    const products = data || [];
    const picked = products.slice(0, 2); // 🔹 chỉ lấy tối đa 2 sản phẩm

    // 3) Ghép câu trả lời text
    let answer;
    if (picked.length === 0) {
      answer =
        "Tạm thời mình chưa tìm thấy đôi giày nào phù hợp với yêu cầu của bạn. Bạn thử mô tả rõ hơn về loại giày, thương hiệu hoặc tầm giá mong muốn nhé.";
    } else {
      const priceText = maxPrice
        ? ` trong tầm khoảng ${maxPrice.toLocaleString("vi-VN")}₫`
        : "";

      const lines = picked.map((p, idx) => {
        const price = Number(p.price || 0).toLocaleString("vi-VN");
        const brand = p.brand ? ` (${p.brand})` : "";
        return `${idx + 1}. ${p.name}${brand} ~ ${price}₫`;
      });

      answer =
        `Dựa trên yêu cầu của bạn${priceText}, mình gợi ý một vài lựa chọn:\n` +
        lines.join("\n") +
        "\nBạn có thể bấm vào sản phẩm để xem chi tiết và chọn size phù hợp nhé.";
    }

    // 4) Trả về cho frontend
    return res.json({
      answer,
      products: picked,
    });
  } catch (err) {
    console.error("❌ Lỗi chatbot:", err);
    return res.status(500).json({
      error: "Chatbot gặp lỗi, vui lòng thử lại sau.",
    });
  }
});

export default router;
