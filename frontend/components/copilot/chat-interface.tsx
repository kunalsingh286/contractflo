'use client'

import { useState, useEffect, useRef } from 'react'
import { fetchAPI } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Bot, User, Send, FileText, Loader2, MessageSquarePlus, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface Citation {
  chunk_id: string
  page_number: number | null
  section_title: string | null
  excerpt: string
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  citations?: Citation[]
}

interface ChatInterfaceProps {
  contractId: string
}

export function ChatInterface({ contractId }: ChatInterfaceProps) {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const quickActions = [
    'Summarize this contract',
    'What are the biggest risks?',
    'When does it expire or auto-renew?',
    'What are our obligations?',
    'What are the termination conditions?',
  ]

  useEffect(() => {
    async function initChat() {
      try {
        const sessions = await fetchAPI(`/contracts/${contractId}/chat/sessions`)
        if (sessions && sessions.length > 0) {
          const sid = sessions[0].id
          setSessionId(sid)
          const msgs = await fetchAPI(`/chat/sessions/${sid}/messages`)
          setMessages(msgs || [])
        } else {
          const newSession = await fetchAPI(`/contracts/${contractId}/chat/sessions`, {
            method: 'POST',
            body: JSON.stringify({ title: 'New Chat' }),
          })
          setSessionId(newSession.id)
        }
      } catch (err) {
        console.error('Failed to init chat', err)
      } finally {
        setInitLoading(false)
      }
    }
    initChat()
  }, [contractId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function handleSend(text: string) {
    if (!text.trim() || !sessionId || loading) return

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text }
    setMessages((prev) => [...prev, userMsg])
    setInputValue('')
    setLoading(true)

    try {
      const response = await fetchAPI(`/chat/sessions/${sessionId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: text }),
      })
      setMessages((prev) => [...prev, response])
    } catch (err) {
      console.error(err)
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: 'Failed to send message. Please try again.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  async function handleNewChat() {
    setInitLoading(true)
    try {
      const newSession = await fetchAPI(`/contracts/${contractId}/chat/sessions`, {
        method: 'POST',
        body: JSON.stringify({ title: 'New Chat' }),
      })
      setSessionId(newSession.id)
      setMessages([])
    } catch (err) {
      console.error(err)
    } finally {
      setInitLoading(false)
    }
  }

  if (initLoading) {
    return (
      <div className="flex justify-center items-center h-[560px] bg-neutral-950/60 text-neutral-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[600px] bg-neutral-950/70 rounded-b-xl overflow-hidden text-neutral-100">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-800 bg-neutral-900/60">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-blue-600/15 border border-blue-500/25 flex items-center justify-center">
            <Bot className="w-4 h-4 text-blue-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white">Contract Copilot</span>
              <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-300 border-blue-500/25">
                Citation-Backed
              </Badge>
            </div>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleNewChat}
          className="h-8 text-xs border-neutral-700 bg-neutral-900 text-neutral-200 hover:text-white hover:bg-neutral-800"
        >
          <MessageSquarePlus className="w-3.5 h-3.5 mr-1.5" /> New Chat
        </Button>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-5">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center space-y-5 py-12 px-4 max-w-xl mx-auto">
            <div className="bg-blue-600/15 border border-blue-500/25 p-3.5 rounded-2xl">
              <Bot className="w-7 h-7 text-blue-400" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-semibold text-base text-white">
                How can I help with this agreement?
              </h3>
              <p className="text-xs sm:text-sm text-neutral-400">
                Ask any legal, financial, or renewal question and verify every answer against source page citations.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {quickActions.map((action) => (
                <button
                  key={action}
                  type="button"
                  onClick={() => handleSend(action)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 border border-neutral-700/80 hover:border-blue-500/50 hover:bg-neutral-800 px-3.5 py-1.5 text-xs font-medium text-neutral-200 hover:text-white transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-blue-400 shrink-0" />
                  {action}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[88%] ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-neutral-900 border border-neutral-700 text-blue-400'
                  }`}
                >
                  {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className="space-y-2 flex-1 min-w-0">
                  <div
                    className={`px-4 py-3 rounded-xl text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-blue-600/20 text-white border border-blue-500/30'
                        : 'bg-neutral-900 text-neutral-100 border border-neutral-800'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>

                  {msg.role === 'assistant' && msg.citations && msg.citations.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                      {msg.citations.map((cit, idx) => (
                        <div
                          key={idx}
                          className="bg-neutral-900/70 border border-neutral-800 rounded-lg p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center gap-1.5 text-blue-300 font-medium">
                            <FileText className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {cit.section_title || 'Contract Clause'}
                              {cit.page_number ? ` · Page ${cit.page_number}` : ''}
                            </span>
                          </div>
                          <p className="text-neutral-400 italic line-clamp-3">&quot;{cit.excerpt}&quot;</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-3 max-w-[85%]">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-neutral-900 border border-neutral-700">
                  <Bot className="w-4 h-4 text-blue-400" />
                </div>
                <div className="px-4 py-3 rounded-xl text-sm bg-neutral-900 text-neutral-300 border border-neutral-800 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-400" /> Reading relevant clauses...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </ScrollArea>

      {/* Input Composer */}
      <div className="p-4 border-t border-neutral-800 bg-neutral-900/70 space-y-2">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            handleSend(inputValue)
          }}
        >
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask a question about this contract..."
            className="flex-1 bg-neutral-950 border-neutral-800 text-neutral-100 placeholder:text-neutral-500 h-10 focus-visible:ring-blue-500"
            disabled={loading}
          />
          <Button
            type="submit"
            disabled={!inputValue.trim() || loading}
            className="bg-blue-600 hover:bg-blue-500 text-white h-10 px-4"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
        <p className="text-[11px] text-neutral-500 text-center">
          Answers are strictly grounded in extracted contract text and page citations.
        </p>
      </div>
    </div>
  )
}
