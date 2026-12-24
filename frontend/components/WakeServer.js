'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Power } from 'lucide-react';
import { api, HEALTH_URL } from '@/lib/api';

const POLL_MS = 4000;
const TIMEOUT_MS = 2 * 60 * 1000;

/**
 * Render free cho backend "ngủ" khi không ai dùng. Lúc đó Cloudflare chặn lời gọi API ngầm (429, không có CORS),
 * chỉ khi trình duyệt mở thẳng địa chỉ backend mới đánh thức được. Nút này mở địa chỉ đó ở tab mới,
 * rồi hỏi lại đều đặn tới khi backend sẵn sàng.
 */
export default function WakeServer({ onReady }) {
  const [state, setState] = useState('idle'); // idle | waking | timeout
  const tabRef = useRef(null);
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    if (state !== 'waking') return undefined;
    const startedAt = Date.now();
    let cancelled = false;
    let timer;
    const poll = async () => {
      const ready = await api.isServerReady();
      if (cancelled) return;
      if (ready) {
        tabRef.current?.close();
        onReadyRef.current();
      } else if (Date.now() - startedAt > TIMEOUT_MS) {
        setState('timeout');
      } else {
        timer = setTimeout(poll, POLL_MS);
      }
    };
    timer = setTimeout(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state]);

  const wake = () => {
    tabRef.current = window.open(HEALTH_URL, '_blank');
    setState('waking');
  };

  const waking = state === 'waking';
  return (
    <div role="status" className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
      <p>
        {waking
          ? 'Đang khởi động máy chủ, thường mất khoảng 1 phút. Nếu tab vừa mở yêu cầu xác minh, hãy làm theo rồi quay lại đây.'
          : state === 'timeout'
            ? 'Máy chủ vẫn chưa phản hồi. Hãy thử lại, hoặc báo quản trị viên nếu vẫn không được.'
            : 'Không kết nối được máy chủ. Có thể máy chủ đang tạm nghỉ vì lâu không có người dùng.'}
      </p>
      <button
        type="button"
        onClick={wake}
        disabled={waking}
        className="inline-flex items-center gap-2 rounded-md bg-amber-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-amber-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-200 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {waking ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Power className="h-4 w-4" aria-hidden />}
        {waking ? 'Đang khởi động...' : 'Đánh thức máy chủ'}
      </button>
    </div>
  );
}
