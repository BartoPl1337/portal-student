import { Notices } from "./notices";
import { heading, newsSpacing } from "@/components/shared/portal-styles";

export default function AnnouncementsPage() {
  return (
    <>
      <h1 className={heading}>Ogłoszenia</h1>
      <div className={newsSpacing}>
        <Notices />
      </div>
    </>
  );
}
