import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bot,
  MessageCircle,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  BrandSettings,
  Dish,
  PromoBanner,
  PublicUser,
  SubmittedOrder,
  UserRole,
} from '../types/restaurant';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { formatCop } from '../utils/menu';
import {
  generateChatbotReply,
  getWelcomeReply,
  type ChatActionId,
  type ChatContext,
  type ChatMessage,
} from '../utils/chatbotEngine';

interface ConciergeChatbotProps {
  readonly brand: BrandSettings;
  readonly role: UserRole;
  readonly user: PublicUser | null;
  readonly dishes: readonly Dish[];
  readonly banners: readonly PromoBanner[];
  readonly orders: readonly SubmittedOrder[];
  readonly cartCount: number;
  readonly onQuickAddDish: (dish: Dish) => void;
  readonly onAction: (actionId: ChatActionId) => void;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ConciergeChatbot({
  brand,
  role,
  user,
  dishes,
  banners,
  orders,
  cartCount,
  onQuickAddDish,
  onAction,
}: ConciergeChatbotProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');

  const ctx: ChatContext = {
    role,
    user,
    brandName: brand.name,
    dishes,
    banners,
    orders,
    cartCount,
  };

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const welcome = getWelcomeReply(ctx);
    return [
      {
        id: 'welcome-0',
        sender: 'bot',
        text: welcome.text,
        time: nowTimeLabel(),
        actions: welcome.actions,
      },
    ];
  });

  const [suggestions, setSuggestions] = useState<readonly string[]>(() => {
    return getWelcomeReply(ctx).suggestions ?? [];
  });

  const sessionKey = `${role}:${user?.id ?? 'guest'}`;
  const prevSessionKeyRef = useRef(sessionKey);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEscapeKey(open, () => setOpen(false));

  // Sync chatbot greeting, role actions and suggestions immediately on session/role switch
  useEffect(() => {
    if (prevSessionKeyRef.current === sessionKey) return;
    prevSessionKeyRef.current = sessionKey;
    const welcome = getWelcomeReply({
      role,
      user,
      brandName: brand.name,
      dishes,
      banners,
      orders,
      cartCount,
    });
    setMessages([
      {
        id: `welcome-${sessionKey}-${Date.now()}`,
        sender: 'bot',
        text: welcome.text,
        time: nowTimeLabel(),
        actions: welcome.actions,
      },
    ]);
    setSuggestions(welcome.suggestions ?? []);
  }, [sessionKey, role, user, brand.name, dishes, banners, orders, cartCount]);

  useEffect(() => {
    if (open && typeof listEndRef.current?.scrollIntoView === 'function') {
      listEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const handleResetChat = () => {
    const welcome = getWelcomeReply(ctx);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'bot',
        text: welcome.text,
        time: nowTimeLabel(),
        actions: welcome.actions,
      },
    ]);
    setSuggestions(welcome.suggestions ?? []);
  };

  const sendUserMessage = (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: clean,
      time: nowTimeLabel(),
    };

    const reply = generateChatbotReply(clean, ctx);
    const botMsg: ChatMessage = {
      id: `bot-${Date.now() + 1}`,
      sender: 'bot',
      text: reply.text,
      time: nowTimeLabel(),
      dishes: reply.dishes,
      actions: reply.actions,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setSuggestions(reply.suggestions ?? []);
    setInput('');
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    sendUserMessage(input);
  };

  const handleTriggerAction = (actionId: ChatActionId) => {
    setOpen(false);
    onAction(actionId);
  };

  const bottomOffset = cartCount > 0 ? 'bottom-20 sm:bottom-5' : 'bottom-5';

  return (
    <div className={`fixed right-4 z-40 sm:right-5 ${bottomOffset}`}>
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            role="dialog"
            aria-modal="false"
            aria-label={`Asistente gastronómico de ${brand.name}`}
            data-testid="chatbot-panel"
            className="mb-3 flex max-h-[min(560px,calc(100dvh-10.5rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[24px] border border-[#1B2620]/15 bg-[#FAF8F3] text-[#1B2620] shadow-[0_28px_70px_-20px_rgba(10,14,11,0.65)] sm:w-[390px] 2xl:w-[420px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-[#141A16] px-4 py-3.5 text-[#FAF8F3]">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#C97A16]/20 text-[#F2BA68] ring-1 ring-[#C97A16]/50">
                  <Bot className="h-4 w-4" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#4ADE80] ring-2 ring-[#141A16]" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-base font-semibold leading-tight">
                      Concierge {brand.name}
                    </h2>
                    <span
                      data-testid="chatbot-role-badge"
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        role === 'admin'
                          ? 'bg-[#C97A16]/25 text-[#F2BA68]'
                          : role === 'cliente'
                            ? 'bg-[#2F6B4F]/35 text-[#A5E0C2]'
                            : 'bg-white/10 text-[#CBD3CD]'
                      }`}
                    >
                      {role === 'admin'
                        ? 'Admin'
                        : role === 'cliente'
                          ? 'Cliente'
                          : 'Visitante'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#A8B2AA]">
                    Sugerencias, cupones y guía en vivo
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleResetChat}
                  aria-label="Reiniciar conversación"
                  title="Reiniciar conversación"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#B8C2BA] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar asistente"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#B8C2BA] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                      msg.sender === 'user'
                        ? 'rounded-br-sm bg-[#141A16] text-[#FAF8F3]'
                        : 'rounded-bl-sm border border-[#1B2620]/10 bg-white text-[#1B2620]'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {/* Recommended Dishes Mini-Cards */}
                    {msg.dishes && msg.dishes.length > 0 && (
                      <ul className="mt-2.5 space-y-2 border-t border-[#1B2620]/10 pt-2.5">
                        {msg.dishes.map((dish) => (
                          <li
                            key={dish.id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF8F3] p-2 ring-1 ring-[#1B2620]/8"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <img
                                src={dish.image}
                                alt={dish.name}
                                className="h-10 w-10 shrink-0 rounded-lg object-cover"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[#141A16]">
                                  {dish.name}
                                </p>
                                <p className="text-[11px] font-bold text-[#A55F0A] tabular-nums">
                                  {formatCop(dish.priceCop)} · {dish.prepMinutes}m
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              data-testid={`chatbot-add-${dish.id}`}
                              onClick={() => onQuickAddDish(dish)}
                              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-[#141A16] px-2.5 text-[10px] font-semibold text-[#FAF8F3] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                              Agregar
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Action Buttons */}
                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {msg.actions.map((action) => (
                          <button
                            key={action.id}
                            type="button"
                            data-testid={`chatbot-action-${action.id}`}
                            onClick={() => handleTriggerAction(action.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#C97A16]/15 px-3 py-1 text-[11px] font-semibold text-[#A55F0A] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" />
                            {action.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="mt-1 px-1 text-[10px] text-[#7D877F] tabular-nums">
                    {msg.time}
                  </span>
                </div>
              ))}
              <div ref={listEndRef} />
            </div>

            {/* Quick Suggestion Chips */}
            {suggestions.length > 0 && (
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-[#1B2620]/8 bg-[#F4EFE4] px-3 py-2">
                {suggestions.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => sendUserMessage(chip)}
                    className="shrink-0 rounded-full border border-[#1B2620]/12 bg-white px-3 py-1 text-[11px] font-medium text-[#2A352E] transition-colors hover:border-[#C97A16] hover:text-[#A55F0A] cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {/* Message Composer */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-[#1B2620]/10 bg-white px-3 py-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pregunta por platos, cupones o pedidos..."
                aria-label="Escribir mensaje al asistente"
                data-testid="chatbot-input"
                className="h-10 min-w-0 flex-1 rounded-xl border border-[#1B2620]/12 bg-[#FAF8F3] px-3 text-xs text-[#141A16] placeholder:text-[#869189] focus:border-[#C97A16] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                data-testid="chatbot-send-button"
                aria-label="Enviar mensaje"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#141A16] text-[#FAF8F3] transition-[background-color,color,transform] duration-150 hover:bg-[#C97A16] hover:text-[#141A16] active:scale-95 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        data-testid="chatbot-toggle-button"
        aria-label={open ? 'Cerrar asistente gastronómico' : 'Abrir asistente gastronómico'}
        className="ml-auto flex h-13 items-center gap-2.5 rounded-full border border-[#E5A243]/40 bg-[#141A16] px-4 text-xs font-semibold text-[#FAF8F3] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.65)] transition-[background-color,transform,border-color] duration-150 hover:border-[#E5A243] hover:bg-[#1E2821] active:scale-95 cursor-pointer"
      >
        <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[#C97A16] text-[#141A16]">
          {open ? (
            <X className="h-4 w-4" />
          ) : (
            <MessageCircle className="h-4 w-4" />
          )}
          {!open && (
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#4ADE80] ring-2 ring-[#141A16]" />
          )}
        </span>
        <span className="hidden sm:inline">
          {open ? 'Cerrar guía' : 'Asistente'}
        </span>
      </button>
    </div>
  );
}
