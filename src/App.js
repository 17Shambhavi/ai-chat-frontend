· JS
import { useState, useRef } from "react";
import ReactMarkdown from "react-markdown";

const BACKEND_URL = "https://ai-chat-production-dba9.up.railway.app";

function App() {
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const [recent, setRecent] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [fullImage, setFullImage] = useState(null);
    const [copiedIndex, setCopiedIndex] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [lastQuery, setLastQuery] = useState(null);
    const fileInputRef = useRef(null);

    const getTime = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setSelectedImage(file);
        setImagePreview(URL.createObjectURL(file));
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith("image/")) {
            setSelectedImage(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const removeImage = () => {
        setSelectedImage(null);
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const copyToClipboard = (text, index) => {
        navigator.clipboard.writeText(text);
        setCopiedIndex(index);
        setTimeout(() => setCopiedIndex(null), 1500);
    };

    const exportChat = () => {
        if (messages.length === 0) return;
        const lines = messages.map(
            (m) => `[${m.time}] ${m.role === "user" ? "You" : "AI"}: ${m.text}`
        );
        const blob = new Blob([lines.join("\n\n")], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `chat-export-${Date.now()}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const runQuery = async (text, imageFile) => {
        setLoading(true);
        let data;
        try {
            if (imageFile) {
                const formData = new FormData();
                formData.append("image", imageFile);
                formData.append("message", text || "What is in this image?");

                const res = await fetch(`${BACKEND_URL}/ai/chat-with-image`, {
                    method: "POST",
                    body: formData,
                });
                data = await res.text();
            } else {
                const res = await fetch(`${BACKEND_URL}/ai/chat`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(text),
                });
                data = await res.text();
            }
        } catch (err) {
            data = "⚠️ Could not reach the server. Please try again in a moment.";
        }
        setMessages((prev) => [...prev, { role: "ai", text: data, time: getTime() }]);
        setLoading(false);
    };

    const sendMessage = async () => {
        if (!message.trim() && !selectedImage) return;

        const userText = message || (selectedImage ? "Uploaded an image" : "");
        const imageFile = selectedImage;

        setMessages((prev) => [
            ...prev,
            { role: "user", text: userText, time: getTime(), image: imagePreview },
        ]);

        setMessage("");
        removeImage();
        setLastQuery({ text: userText, hasImage: !!imageFile });

        await runQuery(userText, imageFile);
    };

    const regenerate = async () => {
        if (!lastQuery || lastQuery.hasImage || loading) return;
        await runQuery(lastQuery.text, null);
    };

    return (
        <div
            style={{ display: "flex", minHeight: "100vh", fontFamily: "'Segoe UI', Arial", background: "#0d0f14", position: "relative" }}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
        >

            <style>{`
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.2; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.96); }
          to { opacity: 1; transform: scale(1); }
        }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2a2d36; border-radius: 10px; }
      `}</style>

            {isDragging && (
                <div style={{
                    position: "fixed", inset: 0, zIndex: 100,
                    background: "rgba(245,158,11,0.08)",
                    border: "3px dashed #f59e0b",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    pointerEvents: "none"
                }}>
                    <div style={{ background: "#161821", padding: "20px 32px", borderRadius: "14px", color: "#f0b429", fontSize: "15px", fontWeight: "600", border: "1px solid #4a3a14" }}>
                        Drop image anywhere to attach
                    </div>
                </div>
            )}

            {/* Sidebar */}
            <div style={{ width: "260px", background: "#13151c", padding: "28px 20px", color: "#f4ede1", display: "flex", flexDirection: "column", borderRight: "1px solid #23262f" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "32px" }}>
                    <div style={{ width: "36px", height: "36px", background: "linear-gradient(135deg, #f59e0b, #d97706)", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px" }}>🤖</div>
                    <div>
                        <div style={{ fontWeight: "700", fontSize: "15px" }}>AI Assistant</div>
                        <div style={{ fontSize: "10px", opacity: 0.5 }}>Groq + Llama Vision</div>
                    </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "28px" }}>
                    <div onClick={() => setMessages([])} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 14px", borderRadius: "8px", background: "rgba(245,158,11,0.15)", cursor: "pointer", fontSize: "13px" }}>
                        <span>💬</span> New Chat
                    </div>
                    <div onClick={() => setShowSettings(true)} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 14px", borderRadius: "8px", cursor: "pointer", fontSize: "13px", opacity: 0.85 }}>
                        <span>⚙️</span> Settings
                    </div>
                    <div
                        onClick={exportChat}
                        style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 14px", borderRadius: "8px", cursor: messages.length ? "pointer" : "not-allowed", fontSize: "13px", opacity: messages.length ? 0.85 : 0.35 }}
                    >
                        <span>⬇️</span> Export Chat
                    </div>
                    <div onClick={() => setMessages([])} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 14px", borderRadius: "8px", cursor: "pointer", fontSize: "13px", opacity: 0.85 }}>
                        <span>🗑️</span> Clear Chat
                    </div>
                </div>

                <div>
                    <div style={{ fontSize: "11px", opacity: 0.4, letterSpacing: "1px", textTransform: "uppercase", marginBottom: "10px" }}>Recent</div>
                    {recent.length === 0 && <div style={{ fontSize: "12px", opacity: 0.3 }}>No recent chats</div>}
                    {recent.map((r, i) => (
                        <div key={i} style={{ fontSize: "12px", padding: "8px 12px", marginBottom: "4px", background: "rgba(255,255,255,0.04)", borderRadius: "8px", cursor: "pointer", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: 0.75 }}>
                            💬 {r}
                        </div>
                    ))}
                </div>

                <div style={{ marginTop: "auto", fontSize: "11px", opacity: 0.35, paddingTop: "14px", borderTop: "1px solid #23262f" }}>
                    {messages.length} message{messages.length !== 1 ? "s" : ""} this session
                </div>
            </div>

            {/* Main */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>

                <div style={{ padding: "18px 28px", background: "#161821", borderBottom: "1px solid #23262f", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                        <div style={{ fontWeight: "600", fontSize: "16px", color: "#f4ede1" }}>Chat</div>
                        <div style={{ fontSize: "12px", color: "#8b8d96" }}>AI is ready to help</div>
                    </div>
                    <div style={{ width: "10px", height: "10px", background: "#34d399", borderRadius: "50%", boxShadow: "0 0 8px #34d399" }}></div>
                </div>

                {/* Messages */}
                <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px", display: "flex", flexDirection: "column", gap: "20px", background: "#0d0f14" }}>
                    {messages.length === 0 && (
                        <div style={{ textAlign: "center", color: "#6b6e78", marginTop: "80px" }}>
                            <div style={{ fontSize: "40px", marginBottom: "12px" }}>✨</div>
                            <div style={{ fontSize: "16px", fontWeight: "500", color: "#cbcdd4" }}>How can I help you today?</div>
                            <div style={{ fontSize: "13px", marginTop: "6px" }}>Ask me anything, or drop an image here</div>
                        </div>
                    )}
                    {messages.map((msg, index) => {
                        const isLastAi = msg.role === "ai" && index === messages.length - 1;
                        return (
                            <div key={index} style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start", alignItems: "flex-end", gap: "10px" }}>
                                {msg.role === "ai" && (
                                    <div style={{ width: "32px", height: "32px", background: "linear-gradient(135deg, #f59e0b, #d97706)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", flexShrink: 0 }}>🤖</div>
                                )}
                                <div style={{ maxWidth: "60%" }}>
                                    {msg.image && (
                                        <img
                                            src={msg.image}
                                            alt="uploaded"
                                            onClick={() => setFullImage(msg.image)}
                                            style={{ maxWidth: "220px", borderRadius: "12px", marginBottom: "6px", display: "block", boxShadow: "0 1px 6px rgba(0,0,0,0.4)", cursor: "pointer" }}
                                        />
                                    )}
                                    <div style={{
                                        padding: "12px 16px",
                                        borderRadius: msg.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                                        background: msg.role === "user" ? "linear-gradient(135deg, #f59e0b, #d97706)" : "#1c1f29",
                                        color: msg.role === "user" ? "#1a1206" : "#e7e8ec",
                                        fontSize: "14px", lineHeight: "1.6",
                                        border: msg.role === "ai" ? "1px solid #2a2d38" : "none",
                                        boxShadow: "0 1px 6px rgba(0,0,0,0.3)"
                                    }}>
                                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "4px", justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>
                                        <span style={{ fontSize: "11px", color: "#5e6068" }}>{msg.time}</span>
                                        {msg.role === "ai" && (
                                            <button
                                                onClick={() => copyToClipboard(msg.text, index)}
                                                style={{ border: "none", background: "none", color: copiedIndex === index ? "#34d399" : "#5e6068", fontSize: "11px", cursor: "pointer", padding: 0 }}
                                            >
                                                {copiedIndex === index ? "✓ Copied" : "Copy"}
                                            </button>
                                        )}
                                        {isLastAi && lastQuery && !lastQuery.hasImage && (
                                            <button
                                                onClick={regenerate}
                                                disabled={loading}
                                                style={{ border: "none", background: "none", color: "#5e6068", fontSize: "11px", cursor: loading ? "not-allowed" : "pointer", padding: 0 }}
                                            >
                                                ↻ Regenerate
                                            </button>
                                        )}
                                    </div>
                                </div>
                                {msg.role === "user" && (
                                    <div style={{ width: "32px", height: "32px", background: "#2a2d38", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", flexShrink: 0 }}>👩‍💻</div>
                                )}
                            </div>
                        );
                    })}
                    {loading && (
                        <div style={{ display: "flex", alignItems: "flex-end", gap: "10px" }}>
                            <div style={{ width: "32px", height: "32px", background: "linear-gradient(135deg, #f59e0b, #d97706)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px" }}>🤖</div>
                            <div style={{ padding: "12px 16px", borderRadius: "16px 16px 16px 4px", background: "#1c1f29", border: "1px solid #2a2d38", display: "flex", gap: "4px", alignItems: "center" }}>
                                {[0, 0.2, 0.4].map((delay, i) => (
                                    <div key={i} style={{ width: "8px", height: "8px", background: "#f59e0b", borderRadius: "50%", animation: `blink 1s infinite ${delay}s` }} />
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Input */}
                <div style={{ padding: "16px 28px", background: "#161821", borderTop: "1px solid #23262f" }}>

                    {imagePreview && (
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "10px", background: "#1c1710", border: "1px solid #4a3a14", borderRadius: "10px", padding: "6px 10px", marginBottom: "10px" }}>
                            <img src={imagePreview} alt="preview" style={{ width: "36px", height: "36px", objectFit: "cover", borderRadius: "6px" }} />
                            <span style={{ fontSize: "12px", color: "#f0b429", maxWidth: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {selectedImage?.name}
                            </span>
                            <button
                                onClick={removeImage}
                                style={{ border: "none", background: "none", color: "#f0b429", cursor: "pointer", fontSize: "16px", lineHeight: 1, padding: "0 4px" }}
                                title="Remove image"
                            >
                                ✕
                            </button>
                        </div>
                    )}

                    <div style={{ display: "flex", gap: "10px", background: "#1c1f29", padding: "10px 14px", borderRadius: "12px", border: "1px solid #2a2d38", alignItems: "center" }}>

                        <input
                            type="file"
                            accept="image/*"
                            ref={fileInputRef}
                            onChange={handleFileSelect}
                            style={{ display: "none" }}
                        />

                        <button
                            onClick={() => fileInputRef.current.click()}
                            title="Attach image"
                            style={{
                                width: "34px", height: "34px", borderRadius: "8px", border: "none",
                                background: selectedImage ? "linear-gradient(135deg, #f59e0b, #d97706)" : "#2a2d38",
                                color: selectedImage ? "#1a1206" : "#f0b429",
                                fontSize: "16px", cursor: "pointer", flexShrink: 0,
                                display: "flex", alignItems: "center", justifyContent: "center"
                            }}
                        >
                            📎
                        </button>

                        <input
                            type="text"
                            style={{ flex: 1, border: "none", outline: "none", fontSize: "14px", color: "#e7e8ec", background: "transparent" }}
                            placeholder={selectedImage ? "Ask something about this image..." : "Type your message..."}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                        />

                        <button
                            onClick={sendMessage}
                            style={{ padding: "8px 20px", borderRadius: "8px", border: "none", background: "linear-gradient(135deg, #f59e0b, #d97706)", color: "#1a1206", fontWeight: "600", fontSize: "13px", cursor: "pointer", flexShrink: 0 }}
                            disabled={loading}
                        >
                            {loading ? "..." : "Send"}
                        </button>
                    </div>
                </div>
            </div>

            {/* Settings modal */}
            {showSettings && (
                <div
                    onClick={() => setShowSettings(false)}
                    style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        style={{ background: "#161821", border: "1px solid #2a2d38", borderRadius: "16px", padding: "26px", width: "360px", color: "#e7e8ec", animation: "fadeIn 0.15s ease-out" }}
                    >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
                            <div style={{ fontWeight: "700", fontSize: "16px" }}>Settings</div>
                            <button onClick={() => setShowSettings(false)} style={{ background: "none", border: "none", color: "#8b8d96", fontSize: "16px", cursor: "pointer" }}>✕</button>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "14px", fontSize: "13px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px", background: "#1c1f29", borderRadius: "8px" }}>
                                <span style={{ color: "#8b8d96" }}>Text model</span>
                                <span>llama-3.3-70b-versatile</span>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px", background: "#1c1f29", borderRadius: "8px" }}>
                                <span style={{ color: "#8b8d96" }}>Vision model</span>
                                <span>llama-4-scout-17b</span>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px", background: "#1c1f29", borderRadius: "8px" }}>
                                <span style={{ color: "#8b8d96" }}>Backend</span>
                                <span>Railway (production)</span>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px", background: "#1c1f29", borderRadius: "8px" }}>
                                <span style={{ color: "#8b8d96" }}>Provider</span>
                                <span>Groq Cloud</span>
                            </div>

                            <button
                                onClick={() => { setMessages([]); setShowSettings(false); }}
                                style={{ marginTop: "6px", padding: "10px", borderRadius: "8px", border: "1px solid #4a3a14", background: "transparent", color: "#f0b429", fontSize: "13px", cursor: "pointer" }}
                            >
                                Clear conversation history
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Fullscreen image viewer */}
            {fullImage && (
                <div
                    onClick={() => setFullImage(null)}
                    style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60, cursor: "zoom-out" }}
                >
                    <img src={fullImage} alt="full" style={{ maxWidth: "85%", maxHeight: "85%", borderRadius: "8px", boxShadow: "0 4px 30px rgba(0,0,0,0.6)" }} />
                </div>
            )}
        </div>
    );
}

export default App;