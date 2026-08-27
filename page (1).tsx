import { SharedProject } from '@/components/SharedProject';

export default async function SharedProjectPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  return <SharedProject projectId={id}/>;
}
