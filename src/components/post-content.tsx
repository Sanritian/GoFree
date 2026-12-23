type Block =
  | { type: "p"; text: string }
  | { type: "ol"; items: string[] }
  | { type: "ul"; items: string[] };

type Section = { title: string; blocks: Block[] };

const SECTION_RE =
  /^(怎么薅|怎么参与|参与方式|活动玩法|注意事项|活动规则|其他说明|温馨提示)[:：]?$/;
const NUM_RE = /^\d+\s*[.、．)]\s*(.+)$/;
const BULLET_RE = /^[·•\-*]\s*(.+)$/;

function parseContent(content: string): Section[] {
  const sections: Section[] = [];
  let current: Section = { title: "", blocks: [] };
  const push = () => {
    if (current.title || current.blocks.length > 0) sections.push(current);
  };

  for (const raw of content.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    const sec = line.match(SECTION_RE);
    if (sec) {
      push();
      current = { title: sec[1], blocks: [] };
      continue;
    }

    const num = line.match(NUM_RE);
    if (num) {
      const last = current.blocks[current.blocks.length - 1];
      if (last && last.type === "ol") last.items.push(num[1].trim());
      else current.blocks.push({ type: "ol", items: [num[1].trim()] });
      continue;
    }

    const bullet = line.match(BULLET_RE);
    if (bullet) {
      const last = current.blocks[current.blocks.length - 1];
      if (last && last.type === "ul") last.items.push(bullet[1].trim());
      else current.blocks.push({ type: "ul", items: [bullet[1].trim()] });
      continue;
    }

    current.blocks.push({ type: "p", text: line });
  }
  push();
  return sections;
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.type === "p") {
          return (
            <p key={i} className="text-[14px] leading-[1.8] text-ink-2 sm:text-[15px]">
              {b.text}
            </p>
          );
        }
        if (b.type === "ol") {
          return (
            <ol key={i} className="space-y-2">
              {b.items.map((item, j) => (
                <li key={j} className="flex gap-3 text-[14px] leading-[1.7] text-ink sm:text-[15px]">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center bg-ink font-mono text-[11px] font-semibold text-paper">
                    {j + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          );
        }
        return (
          <ul key={i} className="space-y-1.5">
            {b.items.map((item, j) => (
              <li key={j} className="flex gap-2 text-[14px] leading-[1.7] text-ink-2 sm:text-[15px]">
                <span className="shrink-0 text-brand">·</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        );
      })}
    </>
  );
}

/** 正文结构化渲染：识别「怎么薅 / 注意事项」等小标题、编号步骤与要点列表 */
export function PostContent({ content }: { content: string }) {
  const sections = parseContent(content);
  return (
    <div className="space-y-6">
      {sections.map((section, i) => {
        const isWarn = section.title === "注意事项";
        return (
          <section key={i}>
            {section.title && (
              <h2 className="mb-3 flex items-center gap-2 font-serif text-[18px] font-bold">
                <span className="h-4 w-1 bg-brand" aria-hidden="true" />
                {section.title}
              </h2>
            )}
            <div
              className={
                isWarn
                  ? "space-y-2 border border-warn/20 bg-warn-soft px-4 py-3"
                  : "space-y-2.5"
              }
            >
              <Blocks blocks={section.blocks} />
            </div>
          </section>
        );
      })}
    </div>
  );
}
