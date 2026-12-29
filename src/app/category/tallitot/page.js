import { GarmentList } from '@/components/Garments';
import { sections } from '@/lib/garments';

export const metadata = { title: sections.tallitot + ' | חנות חב״ד הרצליה פיתוח' };

export default function Page() {
  return <GarmentList category="tallitot" />;
}
