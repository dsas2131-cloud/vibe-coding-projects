import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { X } from 'lucide-react';

// 统一弹窗：锁定背景滚动、进入后聚焦、Tab 循环、Esc 交给调用方决定。
const Modal = forwardRef(function Modal({
  title, eyebrow, onClose, onEscape, training = false, expanded = false, closeLabel, children,
}, ref) {
  const dialog = useRef(null);
  const previousFocus = useRef(null);
  useImperativeHandle(ref, () => dialog.current, []);

  useEffect(() => {
    previousFocus.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = setTimeout(() => dialog.current?.focus(), 20);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      const target = previousFocus.current;
      if (target && document.contains(target)) setTimeout(() => target.focus(), 0);
    };
  }, []);

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (onEscape) onEscape();
      else onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const nodes = [...dialog.current.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')]
      .filter(element => element.getClientRects().length);
    if (!nodes.length) return;
    const first = nodes[0], last = nodes.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return <div className="modal-backdrop">
    <section
      className={`modal ${training ? 'training-modal' : ''} ${expanded ? 'camera-expanded' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      tabIndex="-1"
      ref={dialog}
      onKeyDown={handleKeyDown}
    >
      <div className="modal-top">
        <div>
          <span className="eyebrow">{eyebrow || '体感康复馆'}</span>
          <h2 id="dialog-title">{title}</h2>
        </div>
        <button className="icon-button" aria-label={closeLabel || '关闭弹窗'} onClick={onClose}><X /></button>
      </div>
      {children}
    </section>
  </div>;
});

export default Modal;
