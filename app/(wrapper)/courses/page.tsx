import { RoomList } from "@/components/room-list";
import { heading } from "@/components/portal-styles";

export default function CoursesPage() {
  return (
    <>
      <h1 className={heading}>Pokoje</h1>
      <RoomList />
    </>
  );
}
