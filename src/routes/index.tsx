import { primeManagerPage } from '@/lib/manager/queries';
import { ApiPage } from '@/components/manager/api-page';
import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/manager/dashboard';
export const Route = createFileRoute('/')({
 loader: ({ context }) => primeManagerPage(context.queryClient, 'dashboard'),
 head: () => ({ meta: [{ title: 'Dashboard | Print Up Manager' }, { name: 'description', content: 'Visão geral das finanças, vendas e estoque de filamentos da Print Up.' }, { property: 'og:title', content: 'Dashboard | Print Up Manager' }, { property: 'og:description', content: 'Visão geral das finanças, vendas e estoque de filamentos da Print Up.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
 component: () => <ApiPage><Dashboard/></ApiPage>,
});
