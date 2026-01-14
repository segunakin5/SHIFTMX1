
import React from 'react';

interface ContextMenuProps {
  x: number;
  y: number;
  visible: boolean;
  onClose: () => void;
  options: { label: string; onClick: () => void; icon: string; danger?: boolean }[];
  header?: { title: string; subtitle: string; icon?: string };
}

const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, visible, onClose, options, header }) => {
  if (!visible) return null;

  // Adjust position to keep menu within viewport
  const adjustedX = Math.min(x, window.innerWidth - 240);
  const adjustedY = Math.min(y, window.innerHeight - 300);

  return (
    <>
      <div 
        className="fixed inset-0 z-40" 
        onClick={onClose} 
        onContextMenu={(e) => { e.preventDefault(); onClose(); }}
      />
      <div 
        className="fixed z-50 bg-white border border-slate-200 shadow-2xl rounded-xl py-1 w-60 animate-in fade-in zoom-in duration-100 overflow-hidden"
        style={{ left: adjustedX, top: adjustedY }}
      >
        {header && (
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 mb-1">
            <div className="flex items-center gap-2">
              {header.icon && <i className={`fa-solid ${header.icon} text-indigo-500 text-[10px]`}></i>}
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">
                {header.title}
              </p>
            </div>
            <p className="text-[11px] font-bold text-slate-700 mt-1 leading-tight">
              {header.subtitle}
            </p>
          </div>
        )}
        
        <div className="px-1">
          {options.map((opt, idx) => (
            <button
              key={idx}
              onClick={() => { opt.onClick(); onClose(); }}
              className={`w-full text-left px-3 py-2 text-[11px] font-bold flex items-center gap-3 transition-all rounded-lg ${
                opt.danger 
                  ? 'text-rose-600 hover:bg-rose-50' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-indigo-600'
              }`}
            >
              <i className={`fa-solid ${opt.icon} w-4 text-center opacity-70`}></i>
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
};

export default ContextMenu;
