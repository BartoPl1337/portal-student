import { heading } from "@/components/shared/portal-styles";
import { type Course } from "./types";
import { RoomCard } from "./room-card";
import { LatestUpdates } from "./latest-updates";

export function RoomList({ courses }: { courses: Course[] }) {
  if (courses.length === 0) {
    return <p>Nie masz jeszcze żadnych kursów.</p>;
  }

  return (
    <>
      <h1 className={heading}>Pokoje</h1>
      <LatestUpdates />
      <div className="@container">
        <div className="grid grid-cols-1 gap-3.5 mobile:gap-2.5 @min-[420px]:grid-cols-2 @min-[640px]:grid-cols-3 @min-[840px]:has-[>:nth-child(4)]:grid-cols-4">
          {courses.map((course) => (
            <RoomCard key={course._id} course={course} />
          ))}
        </div>
      </div>
    </>
  );
}
