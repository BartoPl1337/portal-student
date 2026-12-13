import { rooms } from "./portal-data";

export function RoomList() {
  return rooms.map(({ name, icon: Icon, files }, index) => (
    <section
      className="rounded-[17px] p-[18px] target:bg-active"
      id={`room-${index}`}
      key={name}
    >
      <h2 className="flex items-center gap-2.5">
        <Icon />
        {name}
      </h2>
      <p className="mt-2 text-dim">{files.join(" · ")}</p>
    </section>
  ));
}
