'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  MessageCircle,
  Send,
  X,
  ChevronDown,
  Loader2,
  Clock,
  Bot
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Agent configuration
const AGENT_ID = '695bc8116363be71980ee75b'

// Types
interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: Date
}

interface AgentResponse {
  status: 'success' | 'error'
  result: {
    response: string
    action_taken?: string
    data?: Record<string, unknown>
    suggestions?: string[]
  }
  metadata: {
    agent_name: string
    timestamp: string
  }
}

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex gap-1 py-2">
      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
    </div>
  )
}

// Quick reply chips component
function QuickReplies({ onSelect }: { onSelect: (question: string) => void }) {
  const suggestions = [
    'What are your return policies?',
    'How do I track my order?',
    'What payment methods do you accept?',
  ]

  return (
    <div className="flex flex-wrap gap-2 px-4 py-3">
      {suggestions.map((suggestion, index) => (
        <button
          key={index}
          onClick={() => onSelect(suggestion)}
          className="text-xs px-3 py-1.5 rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors duration-200 font-medium"
        >
          {suggestion}
        </button>
      ))}
    </div>
  )
}

// Message bubble component
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.type === 'user'

  return (
    <div className={cn('flex gap-2 mb-4', isUser ? 'justify-end' : 'justify-start')}>
      {!isUser && (
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarImage src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect fill='%230066ff' width='100' height='100'/><text x='50' y='60' font-size='60' fill='white' text-anchor='middle' font-family='Arial'>SA</text></svg>" />
          <AvatarFallback className="bg-blue-600 text-white text-xs">SA</AvatarFallback>
        </Avatar>
      )}
      <div className={cn(
        'max-w-xs lg:max-w-md px-4 py-2 rounded-lg',
        isUser
          ? 'bg-blue-600 text-white rounded-bl-lg'
          : 'bg-gray-200 text-gray-900 rounded-br-lg'
      )}>
        <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
        <p className={cn(
          'text-xs mt-1',
          isUser ? 'text-blue-100' : 'text-gray-500'
        )}>
          {message.timestamp.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          })}
        </p>
      </div>
    </div>
  )
}

// Chat window component
function ChatWindow({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      type: 'agent',
      content: 'Hi! How can I help you today?',
      timestamp: new Date()
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [showSuggestions, setShowSuggestions] = useState(messages.length === 1)

  // Auto-scroll to latest message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  // Handle sending message
  const handleSendMessage = async (messageText?: string) => {
    const textToSend = messageText || input.trim()
    if (!textToSend) return

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: textToSend,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setShowSuggestions(false)
    setIsLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          agent_id: AGENT_ID
        })
      })

      const data = await response.json()

      // Handle both JSON and text responses
      let agentContent = ''
      if (data.success && data.response) {
        const agentResponse = data.response as AgentResponse
        agentContent = agentResponse.result?.response || 'I could not process that request.'
      } else if (data.raw_response) {
        agentContent = data.raw_response
      } else {
        agentContent = 'Sorry, I encountered an error. Please try again.'
      }

      // Add agent message
      const agentMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: agentContent,
        timestamp: new Date()
      }

      setMessages(prev => [...prev, agentMessage])

      // Show suggestions if available
      if (data.success && data.response?.result?.suggestions) {
        setShowSuggestions(true)
      }
    } catch (error) {
      console.error('Error calling agent:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: 'Sorry, I encountered a connection error. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full h-screen sm:h-auto sm:w-96 flex flex-col rounded-lg shadow-2xl border-0 bg-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-t-lg flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="w-8 h-8 border-2 border-blue-400">
            <AvatarImage src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect fill='%230066ff' width='100' height='100'/><text x='50' y='60' font-size='60' fill='white' text-anchor='middle' font-family='Arial'>SA</text></svg>" />
            <AvatarFallback className="bg-blue-400 text-white text-xs">SA</AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold text-sm">Support Assistant</h3>
            <p className="text-xs text-blue-100">Always here to help</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-blue-500 rounded-lg transition-colors duration-200"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages area */}
      <ScrollArea className="flex-1 p-4">
        {messages.map(message => (
          <MessageBubble key={message.id} message={message} />
        ))}
        {isLoading && (
          <div className="flex gap-2 mb-4">
            <Avatar className="w-8 h-8 flex-shrink-0">
              <AvatarFallback className="bg-blue-600 text-white text-xs">SA</AvatarFallback>
            </Avatar>
            <div className="bg-gray-200 text-gray-900 rounded-br-lg px-4 py-2">
              <TypingIndicator />
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </ScrollArea>

      {/* Quick replies */}
      {showSuggestions && !isLoading && messages.length > 1 && (
        <>
          <Separator />
          <QuickReplies onSelect={handleSendMessage} />
        </>
      )}

      {/* Input section */}
      <Separator />
      <div className="p-4 flex gap-2">
        <Input
          placeholder="Type your question..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSendMessage()
            }
          }}
          disabled={isLoading}
          className="text-sm rounded-lg border-gray-300 focus:border-blue-500 focus:ring-blue-500"
        />
        <Button
          onClick={() => handleSendMessage()}
          disabled={isLoading || !input.trim()}
          className="bg-blue-600 hover:bg-blue-700 text-white px-3"
          size="sm"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </div>
    </Card>
  )
}

// Floating chat button (collapsed state)
function ChatWidget({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className="fixed bottom-6 right-6 z-40 group"
    >
      <div className="relative">
        {/* Pulse animation background */}
        {!isOpen && (
          <div className="absolute inset-0 bg-blue-600 rounded-full animate-pulse opacity-50"></div>
        )}
        {/* Main button */}
        <div className={cn(
          'relative w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300',
          isOpen
            ? 'bg-gray-600 hover:bg-gray-700'
            : 'bg-blue-600 hover:bg-blue-700 shadow-lg'
        )}>
          <MessageCircle className="w-6 h-6 text-white" />
        </div>
      </div>
    </button>
  )
}

// Main page component
export default function HomePage() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Customer Support Chat</h1>
              <p className="text-sm text-gray-600">Quick answers to your questions</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Features section */}
          <div className="md:col-span-2 space-y-6">
            <Card className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Welcome to our Support Center</h2>
              <p className="text-gray-700 mb-4">
                We're here to help! Our support team is available to answer any questions you may have about our products and services.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h3 className="font-semibold text-blue-900 mb-2">Fast Responses</h3>
                  <p className="text-sm text-blue-700">Get answers to common questions instantly</p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                  <h3 className="font-semibold text-green-900 mb-2">Always Available</h3>
                  <p className="text-sm text-green-700">24/7 customer support chatbot</p>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                  <h3 className="font-semibold text-purple-900 mb-2">Helpful Resources</h3>
                  <p className="text-sm text-purple-700">Access our knowledge base</p>
                </div>
                <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                  <h3 className="font-semibold text-orange-900 mb-2">Quick Solutions</h3>
                  <p className="text-sm text-orange-700">Find solutions in seconds</p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                Common Questions
              </h3>
              <ul className="space-y-3">
                <li className="flex gap-2">
                  <span className="text-blue-600 font-bold">Q:</span>
                  <span className="text-gray-700">What are your return policies?</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-600 font-bold">Q:</span>
                  <span className="text-gray-700">How do I track my order?</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-600 font-bold">Q:</span>
                  <span className="text-gray-700">What payment methods do you accept?</span>
                </li>
              </ul>
            </Card>
          </div>

          {/* Chat widget section */}
          <div className="md:col-span-1">
            <Card className="p-6 sticky top-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Chat with us</h3>
              <p className="text-sm text-gray-600 mb-4">
                Click the button below to open our chat widget and get instant support.
              </p>
              <Button
                onClick={() => setIsOpen(true)}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                Open Chat
              </Button>
            </Card>
          </div>
        </div>
      </div>

      {/* Chat widget floating button and window */}
      <ChatWidget isOpen={isOpen} onToggle={() => setIsOpen(!isOpen)} />
      {isOpen && (
        <div className="fixed bottom-20 right-6 z-50 max-w-sm">
          <ChatWindow onClose={() => setIsOpen(false)} />
        </div>
      )}
    </div>
  )
}
