import { isValidElement, memo, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
// 主题 CSS 跟着这个懒加载块一起下发，首屏不必为代码高亮付出样式体积
import 'highlight.js/styles/github-dark.css'
import { Check, Copy } from 'lucide-react'
import { cn } from '../lib/utils'

function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractText).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return extractText(node.props.children)
  return ''
}

function CodeBlock({ className, children }: { className?: string; children?: ReactNode }): ReactElement {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const language = /language-([\w-]+)/.exec(className ?? '')?.[1] ?? 'text'
  const text = extractText(children).replace(/\n$/, '')

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopied(false), 1500)
    } catch {
      // 非安全上下文或权限受限时静默降级，不抛未捕获 rejection
    }
  }

  return (
    <div className="group relative my-3 overflow-hidden rounded-lg border border-border bg-[#0b0d12]">
      <div className="flex items-center justify-between border-b border-border/60 px-3 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground">{language}</span>
        <button
          type="button"
          onClick={copy}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground opacity-0 transition hover:bg-white/10 hover:text-foreground group-hover:opacity-100"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? '已复制' : '复制'}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-6">
        <code className={className}>{children}</code>
      </pre>
    </div>
  )
}

/**
 * 助手消息的 markdown 渲染。
 * 块级代码由 CodeBlock 自己带 <pre>，支持无语言标记代码块与高亮后纯文本复制。
 */
export default memo(function MarkdownRenderer({
  text,
  streaming,
}: {
  text: string
  streaming: boolean
}): ReactElement {
  return (
    <div className={cn('md-body text-[14.5px]', streaming && 'streaming')}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          a: ({ children, ...props }) => (
            <a {...props} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          pre: ({ children }) => {
            if (isValidElement<{ className?: string; children?: ReactNode }>(children)) {
              return <CodeBlock className={children.props.className}>{children.props.children}</CodeBlock>
            }
            return <CodeBlock>{children}</CodeBlock>
          },
          code: ({ className, children }) => <code className={className}>{children}</code>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
})
