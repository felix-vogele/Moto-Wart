/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
import { useState } from "react";
import Icon from "./Icon.jsx";

// Leiste mit allen Motorrädern des Nutzers: antippen = wechseln, "+" = neues Bike.
export default function BikeSwitcher({ t, data, onAdded }) {
  const { bikes, bikeRow, bikeLabelOf, selectBike, addBike } = data;
  const [adding, setAdding] = useState(false);

  async function handleAdd() {
    setAdding(true);
    const ok = await addBike();
    setAdding(false);
    if (ok) onAdded?.();
  }

  return (
    <div className="bike-switcher">
      {bikes.map((b) => (
        <button
          key={b.id}
          type="button"
          className="bike-chip"
          aria-pressed={b.id === bikeRow?.id}
          onClick={() => selectBike(b.id)}
        >
          <Icon name="bike" size={16} />
          {bikeLabelOf(b, t.unnamedBike)}
        </button>
      ))}
      <button type="button" className="bike-chip bike-chip-add" onClick={handleAdd} disabled={adding}>
        <Icon name="plus" size={16} />
        {t.addBike}
      </button>
    </div>
  );
}
