import { GarmentList } from '@/components/Garments';
import { sections } from '@/lib/garments';

export const metadata = { title: sections.tzitzit + ' | חנות חב״ד הרצליה פיתוח' };

export default function Page() {
  return <GarmentList category="tzitzit" />;
}
