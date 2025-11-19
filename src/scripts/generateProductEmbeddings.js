// scripts/generateProductEmbeddings.js
require("dotenv/config");                       // nạp biến môi trường từ .env

const OpenAI = require("openai");              // require thay cho import
const { createClient } = require("@supabase/supabase-js");

// Khởi tạo OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Khởi tạo Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

async function main() {
  if (!process.env.SUPABASE_URL) {
    console.error("❌ Thiếu SUPABASE_URL trong .env");
    process.exit(1);
  }
  if (!process.env.OPENAI_API_KEY) {
    console.error("❌ Thiếu OPENAI_API_KEY trong .env");
    process.exit(1);
  }

  console.log("🚀 Bắt đầu generate embeddings cho products...");

  // Lấy các product chưa có embedding
  const { data: products, error } = await supabase
    .from("products")
    .select("id, name, description, brand, price, embedding")
    .is("embedding", null);

  if (error) {
    console.error("❌ Lỗi lấy products:", error);
    process.exit(1);
  }

  console.log(`🔍 Tìm thấy ${products.length} sản phẩm chưa có embedding`);

  for (const p of products) {
    const text =
      `${p.name} | thương hiệu ${p.brand || ""} | giá ${p.price || ""} ` +
      `| mô tả: ${p.description || ""}`;

    console.log(`🧠 Tạo embedding cho product #${p.id} - ${p.name}`);

    const embRes = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: text,
    });

    const embedding = embRes.data[0]?.embedding;
    if (!embedding) {
      console.warn(`⚠️ Không tạo được embedding cho product ${p.id}`);
      continue;
    }

    const { error: upErr } = await supabase
      .from("products")
      .update({ embedding })
      .eq("id", p.id);

    if (upErr) {
      console.error(`❌ Lỗi update embedding cho product ${p.id}:`, upErr);
    } else {
      console.log(`✅ Đã update embedding cho product ${p.id}`);
    }
  }

  console.log("🎉 Hoàn thành generate embeddings.");
}

// Gọi hàm main
main()
  .then(() => {
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
