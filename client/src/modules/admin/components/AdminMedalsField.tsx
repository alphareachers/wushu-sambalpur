import type { MedalRecord, MedalTier } from "../../../types";

export function AdminMedalsField({
  medals,
  onAdd,
  onUpdate,
  onRemove,
}: {
  medals: MedalRecord[];
  onAdd: () => void;
  onUpdate: (index: number, patch: Partial<MedalRecord>) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div className="admin-medals-box">
      <div className="admin-medals-head">
        <strong>Attached Medals (Optional · Updates Achievements)</strong>
        <button type="button" className="btn outline" onClick={onAdd}>
          + Add Medal
        </button>
      </div>
      {medals.map((row, idx) => (
        <div className="admin-medal-edit-row" key={idx}>
          <input
            type="text"
            placeholder="Athlete name"
            value={row.athlete}
            onChange={(e) => onUpdate(idx, { athlete: e.target.value })}
          />
          <select
            value={row.medal}
            onChange={(e) => onUpdate(idx, { medal: e.target.value as MedalRecord["medal"] })}
          >
            <option value="Gold">Gold</option>
            <option value="Silver">Silver</option>
            <option value="Bronze">Bronze</option>
          </select>
          <select
            value={row.tier}
            onChange={(e) => onUpdate(idx, { tier: e.target.value as MedalTier })}
          >
            <option value="State">State</option>
            <option value="National">National</option>
            <option value="International">International</option>
          </select>
          <button type="button" className="btn outline" onClick={() => onRemove(idx)}>
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}
