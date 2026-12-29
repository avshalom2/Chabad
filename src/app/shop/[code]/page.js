import { notFound } from 'next/navigation';
import { garments } from '@/lib/garments';
import { GarmentDetail } from '@/components/Garments';
import { origin } from '@/lib/seo';

export function generateStaticParams() {
  return garments.map(({code}) => ({code}));
}

async function product(params) {
  const {code} = await params;
  return garments.find(p => p.code === code) || notFound();
}

export async function generateMetadata({params}) {
  const p = await product(params);
  const title = p.title + ' | ' + p.brand + ' | חנות חב״ד הרצליה פיתוח';
  return {title, description:p.description, openGraph:{title, description:p.description, images:[origin+p.image]}};
}

export default async function Page({params}) {
  return <GarmentDetail product={await product(params)}/>;
}
