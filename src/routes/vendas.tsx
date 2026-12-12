import { primeManagerPage } from '@/lib/manager/queries';
import { ApiPage } from '@/components/manager/api-page';
import { createFileRoute } from '@tanstack/react-router';
import { RecordsPage } from '@/components/manager/records';
export const Route = createFileRoute('/vendas')({
 loader: ({ context }) => primeManagerPage(context.queryClient, 'sales'),
 head: () => ({ meta: [{ title: 'Vendas | Print Up Manager' }, { name: 'description', content: 'Gerenciamento das vendas e encomendas de impressão 3D da Print Up.' }, { property: 'og:title', content: 'Vendas | Print Up Manager' }, { property: 'og:description', content: 'Gerenciamento das vendas e encomendas de impressão 3D da Print Up.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
 component: () => <ApiPage><RecordsPage mode="sales" /></ApiPage>,
});
