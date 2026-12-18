import React, { useRef } from 'react';
import { Crosshair } from 'lucide-react';

interface TouchControlsProps {
  touchMoveVectorRef: React.MutableRefObject<{ x: number; y: number }>;
  touchFireHeldRef: React.MutableRefObject<boolean>;
  touchFireTriggerRef: React.MutableRefObject<boolean>;
}

const JOYSTICK_MAX_RADIUS = 44;
const JOYSTICK_DEADZONE = 6;

export const TouchControls: React.FC<TouchControlsProps> = ({
  touchMoveVectorRef,
  touchFireHeldRef,
  touchFireTriggerRef,
}) => {
  const knobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const firePointerIdRef = useRef<number | null>(null);

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    touchMoveVectorRef.current = { x: 0, y: 0 };
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    }
  };

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= JOYSTICK_DEADZONE) {
      touchMoveVectorRef.current = { x: 0, y: 0 };
      if (knobRef.current) {
        knobRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0px)`;
      }
      return;
    }

    const clampedDist = Math.min(dist, JOYSTICK_MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const knobX = Math.cos(angle) * clampedDist;
    const knobY = Math.sin(angle) * clampedDist;

    const power = clampedDist / JOYSTICK_MAX_RADIUS;
    touchMoveVectorRef.current = {
      x: Math.cos(angle) * power,
      y: Math.sin(angle) * power,
    };

    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${knobX}px, ${knobY}px, 0px)`;
    }
  };

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (joyPointerIdRef.current !== null) return;
    joyPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateJoystickFromClient(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystickFromClient(e.clientX, e.clientY);
  };

  const handleJoyPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetJoystick();
  };

  const handleFirePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (firePointerIdRef.current !== null) return;
    firePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    touchFireTriggerRef.current = true;
    touchFireHeldRef.current = true;
  };

  const handleFirePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (firePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    firePointerIdRef.current = null;
    touchFireHeldRef.current = false;
  };

  return (
    <div
      className="fixed bottom-4 sm:bottom-6 inset-x-4 sm:inset-x-6 z-20 flex items-end justify-between pointer-events-none select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Left 360-degree Virtual Analog Joystick */}
      <div
        role="application"
        aria-label="Joystick gerak tank"
        onPointerDown={handleJoyPointerDown}
        onPointerMove={handleJoyPointerMove}
        onPointerUp={handleJoyPointerUp}
        onPointerCancel={handleJoyPointerUp}
        className="pointer-events-auto touch-none relative w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-[#0F1F16]/75 border-2 border-[#C9A96E]/45 flex items-center justify-center shadow-xl"
      >
        {/* Crosshair direction guides */}
        <div className="absolute inset-3 rounded-full border border-[#C9A96E]/20 pointer-events-none" />
        <div className="w-1.5 h-1.5 rounded-full bg-[#C9A96E]/40 pointer-events-none" />

        {/* Draggable Thumb Knob */}
        <div
          ref={knobRef}
          className="pointer-events-none absolute w-14 h-14 rounded-full bg-[#E5A93C] border-2 border-[#FFFBEB] shadow-lg flex items-center justify-center"
        >
          <div className="w-5 h-5 rounded-full bg-[#111A14]/25" />
        </div>
      </div>

      {/* Right Fire Button + Tap-to-Aim Tip */}
      <div className="flex flex-col items-end gap-2">
        <div className="text-[11px] font-medium text-[#D6D3CD]/85 bg-[#0F1F16]/80 border border-[#C9A96E]/25 rounded-lg px-2.5 py-1 pointer-events-none">
          Ketuk musuh untuk bidik langsung
        </div>
        <button
          type="button"
          aria-label="Tembak"
          onPointerDown={handleFirePointerDown}
          onPointerUp={handleFirePointerUp}
          onPointerCancel={handleFirePointerUp}
          onContextMenu={(e) => e.preventDefault()}
          className="pointer-events-auto touch-none w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#E5A93C]/90 active:bg-[#F59E0B] border-2 border-[#FFFBEB]/80 text-[#111A14] font-display font-bold text-xs sm:text-sm flex flex-col items-center justify-center gap-1 shadow-xl active:scale-95 transition-transform"
        >
          <Crosshair className="w-6 h-6 sm:w-7 sm:h-7" />
          <span>Tembak</span>
        </button>
      </div>
    </div>
  );
};
