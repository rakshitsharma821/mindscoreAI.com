'use client'

import { useState, useRef, useEffect, FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Send, Sparkles, LogOut, Wallet } from 'lucide-react'
import { MindScoreAILogo } from '@/components/MindScoreAILogo'
import { getWalletAddress, disconnectWallet } from '@/lib/blockchain'
import { useRouter } from 'next/navigation'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

interface AssessmentQuestion {
  id: string
  order: number
  question: string
  inputType: string
}

interface AssessmentAnswer {
  questionId: string
  question: string
  answer: string
}

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL

const FALLBACK_QUESTIONS: AssessmentQuestion[] = [
  'How have you felt emotionally over the last 7 days?',
  'How is your sleep quality recently?',
  'Do you feel rested when you wake up?',
  'How often do you feel anxious or overthinking?',
  'How often do you feel low or hopeless?',
  'How is your energy level during the day?',
  'How well are you able to focus on daily tasks?',
  'How often do you feel socially connected?',
  'How often do you feel lonely?',
  'How is your appetite compared to normal?',
  'How often do you feel irritated or angry?',
  'Do you currently feel overwhelmed by responsibilities?',
  'What is your biggest emotional stress trigger right now?',
  'What helps you feel calmer when stressed?',
  'Is there anything important you want support with right now?',
].map((question, index) => ({
  id: `local_${index + 1}`,
  order: index + 1,
  question,
  inputType: 'text',
}))

function TypingIndicator() {
  return (
    <div className="flex gap-1 px-4 py-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="w-2 h-2 rounded-full bg-primary/60 animate-pulse"
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </div>
  )
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function extractNumber(value: string) {
  const match = value.match(/\d+(\.\d+)?/)
  return match ? Number(match[0]) : null
}

function buildEmpatheticReply(questionId: string, answer: string) {
  const lower = answer.toLowerCase()
  const n = extractNumber(answer)

  if (questionId === 'a1' && typeof n === 'number') {
    if (n <= 3) return 'Thank you for being honest. That sounds like a very heavy week, and your effort to share this matters.'
    if (n <= 6) return 'Thanks for sharing that. It sounds like things are mixed right now, which is very common.'
    return 'Great, it is good to hear there are positive elements in your week.'
  }

  if (questionId === 'a3' && typeof n === 'number') {
    if (n >= 8) return 'I hear that stress is very high right now. We will capture this clearly in your report.'
    if (n >= 5) return 'Thanks. That helps identify where pressure is building.'
    return 'That is useful to know. Lower stress is a strong protective factor.'
  }

  if (questionId === 'a7' && typeof n === 'number') {
    if (n <= 4) return 'Sleep seems affected, and that can heavily impact mood and resilience.'
    if (n <= 7) return 'Noted. Sleep looks somewhat variable, which we will include in your baseline.'
    return 'Good sign. Restful sleep supports emotional stability.'
  }

  if (questionId === 'a10' && typeof n === 'number') {
    if (n <= 2) return 'Thanks for sharing. Limited support can make stress harder to carry.'
    return 'Good to note. Social support often improves coping outcomes.'
  }

  if (lower.includes('overwhelm') || lower.includes('hopeless') || lower.includes('panic')) {
    return 'I hear how intense this feels. Thank you for sharing it so clearly.'
  }

  return 'Thank you, that is helpful context.'
}

function getAuthToken() {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('authToken')
}

function buildAuthHeaders() {
  const token = getAuthToken()
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

export default function CheckInPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([])
  const [answers, setAnswers] = useState<AssessmentAnswer[]>([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [assessmentReady, setAssessmentReady] = useState(false)
  const [assessmentComplete, setAssessmentComplete] = useState(false)
  const router = useRouter()
  const progressPercent = questions.length > 0 ? Math.round(((currentQuestionIndex + 1) / questions.length) * 100) : 0
  const activeQuestion = questions[currentQuestionIndex]

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const address = getWalletAddress()
    if (address) setWalletAddress(address)
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    const initAssessment = async () => {
      if (!BACKEND_URL) {
        setQuestions(FALLBACK_QUESTIONS)
        setMessages([
          {
            id: 'init_1',
            role: 'assistant',
            content:
              "Hello. I'm MindScore AI. I will ask 15 quick questions to understand your emotional baseline and generate your report.",
          },
          {
            id: 'init_2',
            role: 'assistant',
            content: `Q1/15: ${FALLBACK_QUESTIONS[0].question}`,
          },
        ])
        setAssessmentReady(true)
        return
      }

      try {
        const res = await fetch(`${BACKEND_URL}/api/assessment/questions`)
        const data = await res.json()
        const loadedQuestions: AssessmentQuestion[] = Array.isArray(data?.questions) ? data.questions : FALLBACK_QUESTIONS

        setQuestions(loadedQuestions)
        setMessages([
          {
            id: 'init_1',
            role: 'assistant',
            content:
              "Hello. I'm MindScore AI. I will ask 15 quick questions to understand your emotional baseline and generate your report.",
          },
          {
            id: 'init_2',
            role: 'assistant',
            content: `Q1/${loadedQuestions.length}: ${loadedQuestions[0].question}`,
          },
        ])
      } catch {
        setQuestions(FALLBACK_QUESTIONS)
        setMessages([
          {
            id: 'init_1',
            role: 'assistant',
            content:
              "Hello. I'm MindScore AI. I will ask 15 quick questions to understand your emotional baseline and generate your report.",
          },
          {
            id: 'init_2',
            role: 'assistant',
            content: `Q1/15: ${FALLBACK_QUESTIONS[0].question}`,
          },
        ])
      } finally {
        setAssessmentReady(true)
      }
    }

    void initAssessment()
  }, [])

  const handleGenerateReport = async (collectedAnswers: AssessmentAnswer[]) => {
    if (!BACKEND_URL) {
      setMessages((prev) => [
        ...prev,
        {
          id: `report_${Date.now()}`,
          role: 'assistant',
          content: 'Assessment completed. Backend URL is not configured, so report generation is unavailable.',
        },
      ])
      return
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/assessment/report`, {
        method: 'POST',
        headers: buildAuthHeaders(),
        body: JSON.stringify({
          answers: collectedAnswers,
          walletAddress,
        }),
      })
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data?.message || 'Failed to generate report')
      }

      const reportMessage =
        `Assessment report generated.\n\n` +
        `Risk Level: ${data.riskLevel}\n` +
        `Risk Score: ${data.riskScore}/100\n` +
        `${
          data?.scoreBreakdown
            ? `Mood: ${data.scoreBreakdown.mood ?? 'N/A'} | Stress: ${data.scoreBreakdown.stress ?? 'N/A'} | Sleep: ${data.scoreBreakdown.sleep ?? 'N/A'}\n\n`
            : ''
        }` +
        `Summary: ${data.summary}\n\n` +
        `Next Steps:\n- ${Array.isArray(data.recommendations) ? data.recommendations.join('\n- ') : 'Follow up with care team.'}\n\n` +
        `Doctor Handoff: ${data.doctorHandoffStatus}${
          data.riskLevel === 'high'
            ? '\nClinical priority is high. A professional follow-up is strongly recommended.'
            : ''
        }`

      setMessages((prev) => [
        ...prev,
        {
          id: `report_${Date.now()}`,
          role: 'assistant',
          content: reportMessage,
        },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `report_error_${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Report generation failed. Please try again.',
        },
      ])
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!input.trim() || isTyping || !assessmentReady || assessmentComplete || questions.length === 0) return

    const userAnswer = input.trim()
    const activeQuestion = questions[currentQuestionIndex]

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userAnswer,
    }

    const updatedAnswers: AssessmentAnswer[] = [
      ...answers,
      {
        questionId: activeQuestion.id,
        question: activeQuestion.question,
        answer: userAnswer,
      },
    ]

    setMessages((prev) => [...prev, userMessage])
    setAnswers(updatedAnswers)
    setInput('')
    setIsTyping(true)

    const nextIndex = currentQuestionIndex + 1

    if (nextIndex < questions.length) {
      setCurrentQuestionIndex(nextIndex)
      const empathy = buildEmpatheticReply(activeQuestion.id, userAnswer)
      setMessages((prev) => [...prev, { id: `ack_${Date.now()}`, role: 'assistant', content: empathy }])
      await sleep(850)
      setMessages((prev) => [
        ...prev,
        {
          id: `q_${Date.now()}`,
          role: 'assistant',
          content: `Q${nextIndex + 1}/${questions.length}: ${questions[nextIndex].question}`,
        },
      ])
      await sleep(450)
      setIsTyping(false)
      inputRef.current?.focus()
      return
    }

    setAssessmentComplete(true)
    setMessages((prev) => [
      ...prev,
      {
        id: `done_${Date.now()}`,
        role: 'assistant',
        content: 'Thank you. Your answers are complete. Generating your report now...',
      },
    ])

    await handleGenerateReport(updatedAnswers)
    await sleep(900)
    setIsTyping(false)
  }

  const handleWalletAction = () => {
    if (!walletAddress) {
      router.push('/connect-wallet')
      return
    }

    disconnectWallet()
    setWalletAddress(null)
  }

  const scaleOptions =
    activeQuestion?.inputType === 'scale_1_10'
      ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
      : activeQuestion?.inputType === 'scale_1_5'
      ? [1, 2, 3, 4, 5]
      : []

  return (
    <div className="flex flex-col h-screen relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute top-24 -right-20 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />

      <div className="border-b bg-card/90 backdrop-blur-sm px-4 py-3 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3">
          <MindScoreAILogo className="w-6 h-6" />
          {walletAddress ? (
            <span className="font-medium text-sm">
              {walletAddress.substring(0, 10)}...{walletAddress.substring(walletAddress.length - 8)}
            </span>
          ) : (
            <span className="font-medium text-sm text-muted-foreground">Guest Mode</span>
          )}
        </div>
        <Button
          variant="ghost"
          onClick={handleWalletAction}
          className={`h-8 ${walletAddress ? 'text-destructive hover:bg-destructive/10' : ''}`}
        >
          {walletAddress ? (
            <>
              <LogOut className="w-4 h-4 mr-2" />
              Disconnect
            </>
          ) : (
            <>
              <Wallet className="w-4 h-4 mr-2" />
              Connect Wallet
            </>
          )}
        </Button>
      </div>

      <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col">
        {!assessmentComplete && assessmentReady && questions.length > 0 && (
          <div className="px-4 pt-4 relative z-10">
            <div className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm px-4 py-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted-foreground">Assessment Progress</p>
                <p className="text-xs font-medium">{currentQuestionIndex + 1}/{questions.length}</p>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4 relative z-10">
          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`rounded-3xl px-5 py-3.5 max-w-[88%] whitespace-pre-wrap shadow-sm ${
                  message.role === 'user'
                    ? 'bg-gradient-to-br from-primary to-primary/85 text-primary-foreground'
                    : 'bg-card/95 border border-border/70'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="flex items-center gap-2 mb-1">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <span className="text-xs text-primary font-medium">MindScore AI</span>
                  </div>
                )}
                {message.content}
              </div>
            </div>
          ))}

          {isTyping && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSubmit} className="p-4 bg-card/90 backdrop-blur-sm border-t relative z-10">
          {scaleOptions.length > 0 && !assessmentComplete && (
            <div className="mb-3 flex flex-wrap gap-2">
              {scaleOptions.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setInput(String(n))}
                  className={`h-9 min-w-9 px-3 rounded-xl border text-sm font-medium transition-colors ${
                    input === String(n)
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background border-border hover:border-primary/50'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={assessmentComplete ? 'Assessment completed. Report has been generated.' : 'Type your answer...'}
              className="flex-1 p-3 rounded-xl bg-background border border-border resize-none"
              disabled={isTyping || assessmentComplete || !assessmentReady}
              rows={2}
            />
            <Button type="submit" disabled={isTyping || !input.trim() || assessmentComplete || !assessmentReady} size="lg">
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
