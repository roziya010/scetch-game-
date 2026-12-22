import React from 'react';
import { CATEGORY_STYLES, type Lang, type ScratchBlockNode } from '../data/scratchBlueprints';

interface ScratchBlockProps {
  block: ScratchBlockNode;
  lang: Lang;
}

export const ScratchBlock: React.FC<ScratchBlockProps> = ({ block, lang }) => {
  const style = CATEGORY_STYLES[block.cat];
  const isHat = block.kind === 'hat';
  const isC = block.kind === 'c-block' || block.kind === 'c-else';
  const isCap = block.kind === 'cap';

  if (isC) {
    return (
      <div className="flex flex-col select-text">
        {/* Top bar of C-block */}
        <div
          className="px-3 py-1.5 text-[12.5px] font-medium leading-snug rounded-t-md rounded-br-md shadow-xs border"
          style={{
            backgroundColor: style.bg,
            borderColor: style.border,
            color: style.text,
          }}
        >
          {block.text[lang]}
        </div>

        {/* Inner slot */}
        <div
          className="pl-4 py-1.5 flex flex-col gap-1 border-l-[12px]"
          style={{
            borderLeftColor: style.bg,
          }}
        >
          {block.children && block.children.length > 0 ? (
            block.children.map((child, idx) => <ScratchBlock key={idx} block={child} lang={lang} />)
          ) : (
            <div className="h-4 text-[11px] text-slate-400 italic">...</div>
          )}
        </div>

        {/* Optional ELSE arm */}
        {block.kind === 'c-else' && block.elseText && (
          <>
            <div
              className="px-3 py-1 text-[12px] font-medium rounded-r-md border-y border-r"
              style={{
                backgroundColor: style.bg,
                borderColor: style.border,
                color: style.text,
              }}
            >
              {block.elseText[lang]}
            </div>
            <div
              className="pl-4 py-1.5 flex flex-col gap-1 border-l-[12px]"
              style={{
                borderLeftColor: style.bg,
              }}
            >
              {block.elseChildren?.map((child, idx) => (
                <ScratchBlock key={idx} block={child} lang={lang} />
              ))}
            </div>
          </>
        )}

        {/* Bottom jaw of C-block */}
        <div
          className="h-3.5 w-36 rounded-b-md rounded-tr-sm border"
          style={{
            backgroundColor: style.bg,
            borderColor: style.border,
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`px-3 py-1.5 text-[12.5px] font-medium leading-snug shadow-xs border inline-flex items-center self-start max-w-full ${
        isHat
          ? 'rounded-t-[18px] rounded-b-md pt-2.5 mt-1'
          : isCap
          ? 'rounded-t-md rounded-b-lg'
          : 'rounded-md'
      }`}
      style={{
        backgroundColor: style.bg,
        borderColor: style.border,
        color: style.text,
      }}
    >
      <span className="break-words">{block.text[lang]}</span>
    </div>
  );
};
