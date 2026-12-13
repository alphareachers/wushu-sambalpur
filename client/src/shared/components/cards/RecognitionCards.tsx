import { useState } from "react";
import type { Recognition } from "../../../types";
import { gridCount } from "../../utils/routing";
import { ItemModal } from "../modals/ItemModal";
import { OutlineIcon } from "../ui/Icon";

export function RecognitionCards({ items }: { items: Recognition[] }) {
  const [activeItem, setActiveItem] = useState<Recognition | null>(null);

  return (
    <>
      <div className="recognition-grid" data-count={gridCount(items.length)}>
        {items.map((item) => (
          <article className="recognition-card" key={item.id}>
            <div className="recognition-badge" aria-hidden="true">
              <OutlineIcon kind="award" />
            </div>
            <h3>{item.title}</h3>
            {item.summary && <p className="one-line">{item.summary}</p>}
            <button type="button" className="text-link mt-auto" onClick={() => setActiveItem(item)}>
              Read Recognition ↗
            </button>
          </article>
        ))}
      </div>
      <ItemModal group="recognitions" item={activeItem} onClose={() => setActiveItem(null)} />
    </>
  );
}
