import { useRef, useState, type FormEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Sparkles, ArrowUp, RotateCcw, LoaderCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { z } from 'zod';
import { AppShell, PageTitle } from '@/components/freshmind/shared';
import { Button } from '@/components/ui/button';
import { pageHead } from '@/lib/demo-data';

export const Route = createFileRoute('/assistant')({ head: () => pageHead('AI-помощник'), component: Assistant });
const answerSchema = z.object({ response: z.string().trim().min(1) });
type Message = { role: 'user' | 'assistant'; text: string };

function Assistant() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const working = useRef(false);
  const ask = async (q: string) => {
    if (!q.trim() || working.current) return;
    working.current = true;
    setBusy(true);
    setError('');
    const history = [...messages, { role: 'user' as const, text: q.trim() }];
    setMessages(history);
    setInput('');
    try {
      const response = await fetch('/api/gemini-analyze', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: q.trim() }), signal: AbortSignal.timeout(70000),
      });
      let result: unknown;
      try { result = await response.json(); } catch { throw new Error('Не удалось прочитать ответ сервиса. Повторите позже.'); }
      if (!response.ok) {
        const failure = z.object({ error: z.string() }).safeParse(result);
        throw new Error(failure.success ? failure.data.error : 'Не удалось получить ответ Gemini. Повторите позже.');
      }
      const answer = answerSchema.safeParse(result);
      if (!answer.success) throw new Error('Gemini вернул пустой ответ. Повторите вопрос.');
      setMessages([...history, { role: 'assistant', text: answer.data.response }]);
    } catch (e) {
      setError(e instanceof Error && e.name !== 'TimeoutError' && e.name !== 'TypeError' ? e.message : 'Не удалось связаться с Gemini. Проверьте соединение и повторите вопрос.');
      setMessages(messages);
      setInput(q);
    } finally {
      setBusy(false);
      working.current = false;
    }
  };
  const submit = (e: FormEvent) => { e.preventDefault(); void ask(input); };
  return <AppShell>
    <PageTitle title="Ваш AI-помощник" description="Google Gemini помогает с товарами и запасами — без входа в профиль.">
      <Button variant="outline" disabled={busy || !messages.length} onClick={() => { setMessages([]); setError(''); setInput(''); }}><RotateCcw />Новый диалог</Button>
    </PageTitle>
    <div className="demo-notice"><p>Вход не требуется. Помощник использует сведения из вашего вопроса и явно обозначенные демо-товары, но не читает личный каталог. Каждый вопрос рассматривается отдельно; диалоги не сохраняются между посещениями.</p></div>
    <section className="chat-panel" aria-busy={busy}>
      <div className="chat-header"><span className="assistant-banner-icon"><Sparkles /></span><div><strong>FreshMind Assistant</strong><p>Google Gemini · Без входа</p></div></div>
      <div className="chat-messages" aria-live="polite">
        {!messages.length ? <div className="chat-welcome"><div className="chat-sparkles"><Sparkles size={35} /></div><h2>Свежий взгляд на ваши запасы</h2><p>Спросите о демо-товарах или опишите свои остатки и сроки годности.</p><div className="prompt-grid">
          {['Какие товары есть в демо-каталоге?', 'Как следить за сроками годности?', 'Как добавить новый товар?'].map(q => <button disabled={busy} key={q} onClick={() => void ask(q)}><Sparkles size={18} /><span>{q}</span><ArrowUp size={14} /></button>)}
        </div></div> : messages.map((m, i) => <div key={i} className={`chat-message ${m.role}`}><span className="message-avatar">{m.role === 'assistant' ? <Sparkles size={18} /> : 'Вы'}</span><div className="min-w-0"><strong>{m.role === 'assistant' ? 'FreshMind · Gemini' : 'Вы'}</strong><div className="text-sm leading-7 break-words"><ReactMarkdown>{m.text}</ReactMarkdown></div></div></div>)}
      </div>
      {busy && <div role="status" className="flex items-center gap-2 px-6 py-3 text-sm text-muted-foreground"><LoaderCircle aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" /><span>Gemini формирует ответ…</span></div>}
      {error && <div role="alert" className="mx-6 mb-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error} Ваш вопрос сохранён в поле ниже — попробуйте отправить его снова.</div>}
      <form className="chat-composer" onSubmit={submit}><label className="sr-only" htmlFor="question">Ваш вопрос</label><input id="question" value={input} onChange={e => setInput(e.target.value)} placeholder="Спросите о товарах, остатках или сроках…" maxLength={8000} disabled={busy} /><Button type="submit" size="icon" aria-label="Отправить вопрос" disabled={busy || !input.trim()}>{busy ? <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={19} /> : <ArrowUp size={19} />}</Button></form>
      <p className="chat-disclaimer">Gemini может ошибаться. Проверьте рекомендации перед применением. Помощник не изменяет товары самостоятельно.</p>
    </section>
  </AppShell>;
}
