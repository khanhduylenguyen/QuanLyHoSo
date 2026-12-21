'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Ô nhập trong bảng: giữ giá trị cục bộ khi đang gõ, chỉ gọi onCommit
 * khi rời ô (text) hoặc chọn xong (select/date) và giá trị thực sự đổi.
 */
function useDraft(value) {
  const [draft, setDraft] = useState(value ?? '');
  useEffect(() => setDraft(value ?? ''), [value]);
  return [draft, setDraft];
}

// Select bám thẳng theo value: hiển thị chỉ đổi khi hồ sơ thật sự đổi (cập nhật lạc quan
// hoặc kết quả API), nên huỷ hộp thoại lý do / API lỗi thì ô tự về giá trị cũ.
export function InlineSelect({ value, onCommit, className, children, ...rest }) {
  return (
    <select
      value={value ?? ''}
      onChange={(event) => {
        if (event.target.value !== (value ?? '')) onCommit(event.target.value);
      }}
      className={`cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
}

export function InlineDate({ value, onCommit, className, ...rest }) {
  const [draft, setDraft] = useDraft(value);
  // Tránh lưu hai lần cùng một ngày (onChange rồi onBlur trước khi value kịp cập nhật).
  const lastCommitted = useRef(value);
  useEffect(() => {
    lastCommitted.current = value;
  }, [value]);
  const commit = (next) => {
    if (next && next !== value && next !== lastCommitted.current) {
      lastCommitted.current = next;
      onCommit(next);
    }
  };
  return (
    <input
      type="date"
      value={draft}
      onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        // Gõ năm từng chữ số, trình duyệt phát ra 0002, 0020, 0202… — chỉ lưu ngay khi năm đã đủ
        // (chọn từ lịch, hoặc gõ xong 4 số); còn lại chờ rời ô.
        if (Number(next.slice(0, 4)) >= 1900) commit(next);
      }}
      onBlur={(event) => {
        const next = event.target.value;
        if (Number(next.slice(0, 4)) >= 1900) commit(next);
        else setDraft(value ?? '');
      }}
      className={`cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${className}`}
      {...rest}
    />
  );
}

export function InlineText({ value, onCommit, multiline = false, className, ...rest }) {
  const [draft, setDraft] = useDraft(value);
  const commit = () => {
    if (draft.trim() !== (value ?? '').trim()) onCommit(draft.trim());
  };
  const shared = {
    value: draft,
    onChange: (event) => setDraft(event.target.value),
    onBlur: commit,
    className: `focus:outline-none focus:ring-2 ${className}`,
    ...rest,
  };

  return multiline ? (
    <textarea rows={2} {...shared} />
  ) : (
    <input
      type="text"
      {...shared}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
    />
  );
}
