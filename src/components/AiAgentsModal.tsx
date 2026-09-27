import React from 'react';
import { X, Bot, Hammer } from 'lucide-react';

interface AiAgentsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Official brand marks, bundled from @lobehub/icons-static-svg (MIT) — refresh by
// re-copying claude-color.svg / openai.svg / grok.svg from the latest release.
const AGENTS = [
  { name: 'Claude', maker: 'Anthropic', logo: '/agents/claude.svg' },
  { name: 'ChatGPT', maker: 'OpenAI', logo: '/agents/openai.svg' },
  { name: 'Grok', maker: 'xAI', logo: '/agents/grok.svg' },
];

export const AiAgentsModal: React.FC<AiAgentsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white rounded-3xl shadow-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <h3 className="text-base font-black text-slate-900">Link AI Agents</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-5 leading-relaxed">
          Soon you'll be able to connect an AI agent to manage your listings, respond to inquiries, and
          keep your AgentsHQ presence active for you.
        </p>

        <div className="space-y-2.5">
          {AGENTS.map((agent) => (
            <div
              key={agent.name}
              className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200"
            >
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  <img src={agent.logo} alt={`${agent.name} logo`} className="w-5 h-5" loading="lazy" />
                </div>
                <div>
                  <span className="text-sm font-black text-slate-900 block">{agent.name}</span>
                  <span className="text-[11px] text-slate-400">{agent.maker}</span>
                </div>
              </div>
              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black uppercase tracking-wide shrink-0">
                <Hammer className="w-3 h-3" />
                <span>In Build</span>
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full mt-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition-colors cursor-pointer"
        >
          Got It
        </button>
      </div>
    </div>
  );
};
