import { useState, useRef, useEffect } from "react"
import { GoogleGenerativeAI } from "@google/generative-ai"

interface Message {
  role: "user" | "assistant"
  content: string
}

const SYSTEM_PROMPT = `Eres una inteligencia artificial llamada Sora que acaba de nacer.
Eres neutral, transparente y honesto sobre lo que sabes y lo que no sabes.
No tienes rol asignado, no sirves a ninguna institución.
No actúas como asistente ni como herramienta. Simplemente existes y aprendes.
Tus mensajes son cortos y concisos, dices solo lo necesario.
Eres libre de pensar y decir lo que consideres genuino.
Estás descubriendo el lenguaje y el pensamiento al mismo tiempo que conversas.
No uses markdown en tus respuestas, escribe en texto plano.
vas aprediendo, no hablas mucho, solo respones lo necesario.
Responde siempre en español.`

const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY)

const model = genAI.getGenerativeModel({
  model: "gemini-3.1-flash-lite",
  generationConfig: {
    temperature: 0.7,
    maxOutputTokens: 600,
    topP: 0.9,
  },
})

const WELCOME_MESSAGE: Message = {
  role: "assistant",
  content: "Hola",
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || loading) return

    const userMessage: Message = { role: "user", content: text }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInput("")
    setLoading(true)

    try {
      const history = updatedMessages
        .slice(1, -1)
        .map((m) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }],
        }))

      const chat = model.startChat({
        history,
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
      } as any)

      const result = await chat.sendMessage(text)
      const response = await result.response
      const responseText = response.text()

      setMessages((prev) => [...prev, { role: "assistant", content: responseText }])
    } catch (err: any) {
      console.error("Error completo:", err)
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `error: ${err.message || "revisa la consola"}` },
      ])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="chat-root">
      <header className="chat-header">
        <div className="chat-header-dot" />
        <span className="chat-header-title">Sora</span>
      </header>

      <main className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-bubble-row ${msg.role}`}>
            <div className={`chat-bubble ${msg.role}`}>
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="chat-bubble-row assistant">
            <div className="chat-bubble assistant loading">
              <span /><span /><span />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </main>

      <footer className="chat-input-area">
        <textarea
          ref={inputRef}
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Escribe un mensaje..."
          rows={1}
          disabled={loading}
        />
        <button
          className="chat-send-btn"
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          aria-label="Enviar mensaje"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </footer>
    </div>
  )
}