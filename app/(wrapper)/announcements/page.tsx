import { Notices } from "@/components/notices";
import { heading, newsSpacing } from "@/components/portal-styles";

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
