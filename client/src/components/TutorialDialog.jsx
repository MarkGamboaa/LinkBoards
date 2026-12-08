import { useState } from 'react';
import Modal from './Modal.jsx';

// Miniature boards and links for the step pictures. Animations live in index.css (.tut-*).
const Row = ({ color, width = 'w-14', className = '', style }) => (
  <div className={`flex items-center gap-1.5 border-t border-hairline bg-card px-2.5 py-1.5 ${className}`} style={style}>
    <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${color}`} />
    <span className={`h-1.5 rounded-full bg-base-content/25 ${width}`} />
  </div>
);

const Pill = ({ publicBoard = false, className = '' }) => (
  <span className={`rounded-full border px-1.5 text-[8px] font-bold leading-[14px] ${publicBoard ? 'border-success text-success' : 'border-hairline-strong text-slate'} ${className}`}>
    {publicBoard ? 'Public' : 'Private'}
  </span>
);

const Board = ({ title, children, pill = <Pill />, className = '', style }) => (
  <div className={`w-28 shrink-0 overflow-hidden rounded-lg border border-hairline-strong bg-card text-left shadow-sm ${className}`} style={style}>
    <div className="flex items-center justify-between gap-1 px-2.5 py-1.5">
      <span className="truncate text-[11px] font-extrabold">{title}</span>
      {pill}
    </div>
    {children}
  </div>
);

const SearchBox = ({ children }) => (
  <div className="flex h-7 w-48 items-center gap-1.5 rounded-md bg-primary px-2 text-[11px] text-white shadow-sm">
    {children}
  </div>
);

const Cursor = ({ className = '', style }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={`absolute h-5 w-5 drop-shadow ${className}`} style={style}>
    <path d="M5 3l14 8-6 1.5L10 19z" fill="white" stroke="black" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

const STEPS = [
  {
    title: 'Welcome to LinkBoards',
    body: 'Keep the sites you use every day on boards, grouped your way: School, Work, Streaming, anything. Here is a quick tour of what you can do.',
    art: (
      <div className="flex items-start gap-3">
        <Board title="School" className="tut-pop"><Row color="bg-red-500" /><Row color="bg-sky-500" width="w-10" /><Row color="bg-green-500" /></Board>
        <Board title="Socials" className="tut-pop" style={{ animationDelay: '.15s' }}><Row color="bg-blue-500" width="w-12" /><Row color="bg-pink-500" /></Board>
        <Board title="Development" pill={null} className="tut-pop" style={{ animationDelay: '.3s' }}><Row color="bg-slate-400" width="w-10" /><Row color="bg-orange-500" /><Row color="bg-violet-500" width="w-12" /></Board>
      </div>
    ),
  },
  {
    title: 'Make a board',
    body: 'Press New board and start blank or from a template. Templates come filled with popular links you can keep or remove.',
    art: (
      <div className="flex items-center gap-5">
        <span className="tut-press rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm">+ New board</span>
        <Board title="Cycling" className="tut-late">
          <Row color="bg-orange-500" className="tut-late" style={{ animationDelay: '.2s' }} />
          <Row color="bg-green-600" width="w-10" className="tut-late" style={{ animationDelay: '.4s' }} />
          <Row color="bg-sky-500" className="tut-late" style={{ animationDelay: '.6s' }} />
        </Board>
      </div>
    ),
  },
  {
    title: 'Add links',
    body: 'Press Add link on any board and paste a URL. The title and icon fill in by themselves, and LinkBoards suggests which board the link fits best.',
    art: (
      <div className="flex flex-col items-center gap-2.5">
        <div className="flex h-7 w-48 items-center rounded-md border border-hairline-strong bg-card px-2 text-[11px] shadow-sm">
          <span className="tut-type font-medium" style={{ '--tut-w': '11ch' }}>youtube.com</span>
          <span className="tut-caret ml-px h-3.5 w-px bg-base-content" />
        </div>
        <div className="flex items-start gap-3">
          <Board title="Socials">
            <Row color="bg-blue-500" />
            <Row color="bg-red-600" width="w-12" className="tut-late" />
          </Board>
          <span className="tut-late mt-2 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">Suggested: Socials</span>
        </div>
      </div>
    ),
  },
  {
    title: 'Drag to organise',
    body: 'Drag a board to change its place. Drag a link to reorder it, or drop it onto another board to move it there. Everything saves when you let go.',
    art: (
      // One loop, two acts: a link is dragged from Inbox into School, then School is dragged to swap places with Inbox.
      <div className="tut-loop relative flex items-start gap-12">
        <Board title="Inbox" className="tut-swap-right"><Row color="bg-sky-500" /><div className="tut-collapse h-[23px]" /><Row color="bg-green-500" width="w-10" /></Board>
        <div className="tut-swap-left relative">
          <Board title="School">
            <Row color="bg-red-500" width="w-12" /><Row color="bg-amber-500" />
            <div className="tut-slot relative h-[23px] border-t border-dashed border-primary/60">
              <Row color="bg-violet-500" className="tut-fill absolute inset-0" />
            </div>
          </Board>
          <Cursor className="tut-cursor2 right-3 top-2" />
        </div>
        {/* The moving link: starts in Inbox's second row and lands in School's empty slot (dx = board width + gap). */}
        <div className="tut-drag absolute left-px top-[52px] w-[110px]" style={{ '--tut-dx': '160px', '--tut-dy': '23px' }}>
          <Row color="bg-violet-500" className="rounded border border-primary shadow-lg" />
          <Cursor className="-bottom-2 right-4" />
        </div>
      </div>
    ),
  },
  {
    title: 'Find anything fast',
    body: 'Press / anywhere to jump to search. It looks through board names, link titles and addresses at once.',
    art: (
      <div className="flex flex-col items-center gap-2.5">
        <SearchBox>
          <kbd className="rounded border border-white/50 px-1 text-[10px]">/</kbd>
          <span className="tut-type" style={{ '--tut-w': '6ch' }}>canvas</span>
          <span className="tut-caret h-3.5 w-px bg-white" />
        </SearchBox>
        <div className="flex items-start gap-3">
          <Board title="School"><Row color="bg-red-500" /><Row color="bg-sky-500" width="w-10" className="tut-dim" /></Board>
          <Board title="Streaming" className="tut-dim"><Row color="bg-red-600" width="w-12" /><Row color="bg-orange-500" /></Board>
        </div>
      </div>
    ),
  },
  {
    title: 'Open a board',
    body: 'Click a board’s name to open it. There you can rename it, edit or delete links (with Undo), and switch between a list and preview cards.',
    art: (
      <div className="w-64 rounded-lg border border-hairline-strong bg-card p-2.5 text-left shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[12px] font-extrabold">Design Inspo</span>
          <span className="flex overflow-hidden rounded border border-hairline text-[8px] font-bold">
            <span className="tut-swap-a bg-primary px-1.5 py-0.5 text-white">List</span>
            <span className="tut-swap-b bg-primary px-1.5 py-0.5 text-white">Cards</span>
          </span>
        </div>
        <div className="relative h-[66px]">
          <div className="tut-swap-a absolute inset-0">
            <Row color="bg-violet-500" width="w-24" /><Row color="bg-amber-400" width="w-20" /><Row color="bg-sky-500" width="w-28" />
          </div>
          <div className="tut-swap-b absolute inset-0 grid grid-cols-3 gap-1.5">
            {['bg-violet-300', 'bg-amber-200', 'bg-sky-300'].map((color) => (
              <div key={color} className="overflow-hidden rounded border border-hairline">
                <div className={`h-9 ${color}`} />
                <div className="m-1 h-1.5 rounded-full bg-base-content/25" />
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
  },
  {
    title: 'Share it',
    body: 'Boards start Private. Make one Public to list it on Public Boards, where anyone can copy it. To edit together, open a board and create an invite link for friends.',
    art: (
      <div className="flex items-center gap-4">
        <Board
          title="Rubik’s"
          pill={(
            <span className="relative">
              <Pill className="tut-swap-a" />
              <Pill publicBoard className="tut-swap-b absolute right-0 top-0" />
            </span>
          )}
        >
          <Row color="bg-green-600" /><Row color="bg-amber-500" width="w-10" />
        </Board>
        <div className="tut-late flex items-center gap-1.5 rounded-full border border-hairline-strong bg-card px-2.5 py-1 text-[10px] font-semibold shadow-sm">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="h-3 w-3 text-primary">
            <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
          </svg>
          Invite link copied
        </div>
      </div>
    ),
  },
  {
    title: 'Bring your bookmarks',
    body: 'On your Profile you can import bookmarks from your browser into boards, or export your boards as a bookmarks file. You can replay this tour from the Tour button.',
    art: (
      <div className="flex items-center gap-3">
        <div className="flex w-20 flex-col items-center gap-1 rounded-lg border border-hairline-strong bg-card px-2 py-3 shadow-sm">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="h-7 w-7 text-primary">
            <path d="M6 3h9l4 4v14H6z" /><path d="M10 10v6l2-1.5 2 1.5v-6z" fill="currentColor" />
          </svg>
          <span className="text-[9px] font-semibold text-slate">bookmarks.html</span>
        </div>
        <svg aria-hidden="true" viewBox="0 0 40 12" className="tut-nudge h-3 w-10 text-primary" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M2 6h34M31 1l5 5-5 5" />
        </svg>
        <Board title="Imported">
          <Row color="bg-blue-500" className="tut-late" />
          <Row color="bg-red-500" width="w-10" className="tut-late" style={{ animationDelay: '.15s' }} />
          <Row color="bg-green-500" className="tut-late" style={{ animationDelay: '.3s' }} />
        </Board>
      </div>
    ),
  },
];

export default function TutorialDialog({ onClose }) {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;

  return (
    <Modal onClose={onClose} labelledBy="tutorial-title" describedBy="tutorial-body" className="max-w-md">
      {/* Keyed by step so each picture's animation starts from the beginning. */}
      <div key={step} aria-hidden="true" className="tutorial-stage -mx-1 mb-5 flex h-44 items-center justify-center overflow-hidden rounded-xl border border-hairline">
        {STEPS[step].art}
      </div>
      <p className="text-xs font-bold uppercase tracking-wider text-primary">Step {step + 1} of {STEPS.length}</p>
      <h2 id="tutorial-title" className="mt-1 text-2xl font-extrabold tracking-[-0.02em]">{STEPS[step].title}</h2>
      <p id="tutorial-body" className="mt-3 min-h-[6rem] leading-relaxed text-charcoal" aria-live="polite">{STEPS[step].body}</p>
      <div className="mt-4 flex justify-center gap-1.5" aria-hidden="true">
        {STEPS.map((item, index) => (
          <span key={item.title} className={`h-1.5 rounded-full transition-all ${index === step ? 'w-5 bg-primary' : 'w-1.5 bg-base-300'}`} />
        ))}
      </div>
      <div className="mt-6 flex items-center gap-2">
        {!last && <button type="button" className="btn btn-ghost btn-sm mr-auto" onClick={onClose}>Skip</button>}
        <span className={last ? 'mr-auto' : 'hidden'} />
        {step > 0 && <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>Back</button>}
        <button type="button" className="btn btn-primary" onClick={last ? onClose : () => setStep(step + 1)} autoFocus>
          {last ? 'Get started' : 'Next'}
        </button>
      </div>
    </Modal>
  );
}
