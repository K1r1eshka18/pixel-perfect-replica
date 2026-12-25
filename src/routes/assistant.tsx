import { useState, type FormEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Sparkles, ArrowUp, Package, Tags, TriangleAlert, RotateCcw } from 'lucide-react';
import { AppShell, PageTitle, DemoNotice } from '@/components/freshmind/shared';
import { Button } from '@/components/ui/button';
import { askFreshMind } from '@/lib/assistant.functions';
import { pageHead } from '@/lib/demo-data';

export const Route = createFileRoute('/assistant')({
  head: () => pageHead('AI-помощник'),
  component: Assistant,
});

function Assistant() {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([]);
  const ask = async (question: string) => {
    if (!question.trim() || busy) return;
    setMessages(m => [...m, { role: 'user', text: question.trim() }]);
    setInput('');
    setBusy(true);
    try {
      const reply = await askFreshMind({ data: { question } });
      setMessages(m => [...m, { role: 'assistant', text: reply.text }]);
    } catch {
      setMessages(m => [...m, { role: 'assistant', text: 'Не удалось отправить вопрос. Попробуйте снова.' }]);
    } finally {
      setBusy(false);
    }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void ask(input); };
  return <AppShell>
    <PageTitle title="Ваш AI-помощник" description="Вопросы о демонстрационном каталоге FreshMind.">
      <Button variant="outline" onClick={() => setMessages([])} disabled={!messages.length || busy}><RotateCcw/>Новый диалог</Button>
    </PageTitle>
    <DemoNotice/>
    <section className="chat-panel">
      <div className="chat-header"><span className="assistant-banner-icon"><Sparkles size={21}/></span>
        <div><strong>FreshMind Assistant</strong><p><span className="status-dot"/>Gemini · демо-данные</p></div>
      </div>
      <div className="chat-messages" aria-live="polite">
        {messages.length === 0 ? <div className="chat-welcome">
          <div className="chat-sparkles"><Sparkles size={35}/></div><h2>Свежий взгляд на ваши запасы</h2>
          <p>Задайте вопрос о товарах и рекомендациях.</p>
          <div className="prompt-grid">
            {[{ text: 'Какие товары имеют высокий риск списания?', icon: TriangleAlert },
              { text: 'Какие скидки рекомендованы?', icon: Tags },
              { text: 'Сколько молока осталось на складе?', icon: Package }].map(p =>
              <button key={p.text} disabled={busy} onClick={() => void ask(p.text)}><p.icon size={18}/><span>{p.text}</span><ArrowUp size={14}/></button>)}
          </div>
        </div> : messages.map((m, i) => <div key={i} className={`chat-message ${m.role}`}>
          <span className="message-avatar">{m.role === 'assistant' ? <Sparkles size={18}/> : 'АА'}</span>
          <div><strong>{m.role === 'assistant' ? 'FreshMind' : 'Вы'}</strong><p style={{ whiteSpace: 'pre-wrap' }}>{m.text}</p></div>
        </div>)}
        {busy && <p>Готовлю ответ…</p>}
      </div>
      <form className="chat-composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="question">Ваш вопрос</label>
        <input id="question" value={input} onChange={e => setInput(e.target.value)} placeholder="Спросите о товарах, остатках или рисках..." maxLength={1000}/>
        <Button type="submit" size="icon" aria-label="Отправить вопрос" disabled={!input.trim() || busy}><ArrowUp size={19}/></Button>
      </form>
      <p className="chat-disclaimer">Ответы основаны на демонстрационных данных. Проверяйте рекомендации перед применением.</p>
    </section>
  </AppShell>;
}
