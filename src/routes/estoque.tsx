import { primeManagerPage } from '@/lib/manager/queries';
import { ApiPage } from '@/components/manager/api-page';
import { createFileRoute } from '@tanstack/react-router';
import { InventoryPage } from '@/components/manager/inventory';
export const Route = createFileRoute('/estoque')({
 loader: ({ context }) => primeManagerPage(context.queryClient, 'inventory'),
 head: () => ({ meta: [{ title: 'Estoque de filamentos | Print Up Manager' }, { name: 'description', content: 'Controle de filamentos, compras, consumos e ajustes de estoque da Print Up.' }, { property: 'og:title', content: 'Estoque de filamentos | Print Up Manager' }, { property: 'og:description', content: 'Controle de filamentos, compras, consumos e ajustes de estoque da Print Up.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
 component: () => <ApiPage><InventoryPage/></ApiPage>,
});
