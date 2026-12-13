import { RoomList } from "@/components/room-list";
import { heading } from "@/components/portal-styles";

export default function MaterialsPage() {
  return (
    <>
      <h1 className={heading}>Pliki</h1>
      <RoomList />
    </>
  );
}
