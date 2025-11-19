import React, { useState } from "react";

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState([]);
  const [busy, setBusy] = useState(false);

   async function send() {
    if (!input.trim() || busy) return;

    const userMsg = { role: "user", text: input };
    setMsgs((m) => [...m, userMsg]);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg.text,   // 🔹 quan trọng: gửi field message
        }),
      });

      if (!res.ok) {
        // nếu backend trả 400/500 thì ném lỗi để rơi vào catch
        const errJson = await res.json().catch(() => null);
        const msg = errJson?.error || `HTTP ${res.status}`;
        throw new Error(msg);
      }

      const data = await res.json();

      const aiMsg = {
        role: "assistant",
        text: data?.answer || "Mình chưa có gợi ý phù hợp.",
        products: data?.products || [],
      };

      setMsgs((m) => [...m, aiMsg]);
    } catch (e) {
      console.error("Lỗi gọi chatbot:", e);
      setMsgs((m) => [
        ...m,
        {
          role: "assistant",
          text: "Xin lỗi, có lỗi kết nối máy chủ.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-6 right-6 rounded-full bg-slate-900 text-white px-4 py-3 shadow-lg"
      >
        Tư vấn giày
      </button>

      {open && (
        <div className="fixed bottom-20 right-6 w-96 max-h-[70vh] rounded-2xl border bg-white shadow-lg flex flex-col">
          <div className="p-3 border-b font-semibold">Chatbot tư vấn sản phẩm</div>
          <div className="flex-1 overflow-auto p-3 space-y-3">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "text-right" : ""}>
                <div
                  className={`inline-block rounded-xl px-3 py-2 ${
                    m.role === "user"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-800"
                  }`}
                >
                  {m.text}
                </div>
                {m.products?.length ? (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {m.products.slice(0, 4).map((p) => (
                      <a
                        key={p.id}
                        href={`/product/${p.id}`}
                        className="border rounded-lg p-2 hover:shadow"
                      >
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="h-20 w-full object-cover rounded"
                          />
                        ) : (
                          <div className="h-20 w-full bg-slate-100 rounded" />
                        )}
                        <div className="text-sm font-medium mt-1 line-clamp-2">
                          {p.name}
                        </div>
                        <div className="text-xs text-slate-600">
                          {Number(p.price || 0).toLocaleString("vi-VN")}₫
                        </div>
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {busy && (
              <div className="text-left">
                <div className="inline-block rounded-xl px-3 py-2 bg-slate-100 text-slate-800">
                  Đang suy nghĩ…
                </div>
              </div>
            )}
          </div>
          <div className="p-3 border-t flex gap-2">
            <input
              className="flex-1 rounded-lg border px-3 py-2"
              placeholder="Bạn cần giày như thế nào?"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
            />
            <button
              onClick={send}
              disabled={busy}
              className="rounded-lg bg-slate-900 text-white px-4 disabled:opacity-50"
            >
              Gửi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
