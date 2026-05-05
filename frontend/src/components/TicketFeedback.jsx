import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

const EMOJIS = ['', '😞', '😐', '🙂', '😊', '🤩'];
const LABELS = ['', 'ضعيف', 'مقبول', 'جيد', 'جيد جداً', 'ممتاز 🎉'];

export default function TicketFeedback() {
  const { ticket_number } = useParams();
  const [searchParams] = useSearchParams();
  const [rating, setRating] = useState(parseInt(searchParams.get('rating') || '0'));
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [state, setState] = useState('idle'); // idle | submitting | done | error | notfound

  useEffect(() => {
    document.title = 'تقييم الدعم الفني';
  }, []);

  const submit = async () => {
    if (!rating) return;
    setState('submitting');
    try {
      const res = await fetch(`/api/csat/${ticket_number}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment }),
      });
      if (res.status === 404) { setState('notfound'); return; }
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || 'Error'); }
      setState('done');
    } catch (e) {
      console.error(e);
      setState('error');
    }
  };

  const displayRating = hover || rating;

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-900 via-slate-900 to-slate-950 flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md bg-slate-800/80 backdrop-blur-xl rounded-3xl border border-slate-700/50 shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="bg-gradient-to-r from-teal-700 to-emerald-700 px-8 py-8 text-center">
          <div className="text-5xl mb-3">⭐</div>
          <h1 className="text-xl font-bold text-white">كيف كانت تجربتك؟</h1>
          <p className="text-teal-200 text-sm mt-1">التذكرة: <span className="font-mono font-bold text-white">{ticket_number}</span></p>
        </div>

        <div className="p-8">
          {state === 'done' ? (
            <div className="text-center py-6">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-xl font-bold text-white mb-2">شكراً على تقييمك!</h2>
              <p className="text-slate-400 text-sm">رأيك يساعدنا على تحسين جودة الدعم الفني.</p>
            </div>
          ) : state === 'notfound' ? (
            <div className="text-center py-6">
              <div className="text-5xl mb-4">🔍</div>
              <p className="text-slate-400">التذكرة غير موجودة أو لا تزال مفتوحة.</p>
            </div>
          ) : (
            <>
              {/* Star Emojis */}
              <div className="flex justify-center gap-3 mb-2">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    onClick={() => setRating(val)}
                    onMouseEnter={() => setHover(val)}
                    onMouseLeave={() => setHover(0)}
                    className={`text-4xl transition-all duration-150 ${val <= displayRating ? 'scale-125' : 'opacity-40 scale-100'}`}
                    style={{ lineHeight: 1 }}
                  >
                    {EMOJIS[val]}
                  </button>
                ))}
              </div>

              {/* Label */}
              <p className="text-center text-teal-400 font-semibold text-sm mb-5 h-5">
                {displayRating ? LABELS[displayRating] : ''}
              </p>

              {/* Comment */}
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="أضف تعليقاً (اختياري)..."
                rows={3}
                className="w-full bg-slate-700/60 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-teal-500/50 mb-5"
              />

              {/* Submit */}
              <button
                onClick={submit}
                disabled={!rating || state === 'submitting'}
                className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 disabled:opacity-40 text-white font-semibold rounded-xl py-3 transition-all shadow-lg shadow-teal-900/40"
              >
                {state === 'submitting' ? 'جاري الإرسال...' : 'إرسال التقييم'}
              </button>

              {state === 'error' && (
                <p className="text-red-400 text-sm text-center mt-3">حدث خطأ، حاول مرة أخرى.</p>
              )}
            </>
          )}
        </div>

        <div className="px-6 py-3 bg-slate-900/40 text-center">
          <p className="text-slate-600 text-xs">نظام إدارة تكنولوجيا المعلومات</p>
        </div>
      </div>
    </div>
  );
}
