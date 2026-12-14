import { createFileRoute } from '@tanstack/react-router';
import { RecordsPage } from '@/components/manager/records';
export const Route = createFileRoute('/financeiro')({
 head: () => ({ meta: [{ title: 'Financeiro | Print Up Manager' }, { name: 'description', content: 'Controle de entradas, despesas e resultados financeiros da Print Up.' }, { property: 'og:title', content: 'Financeiro | Print Up Manager' }, { property: 'og:description', content: 'Controle de entradas, despesas e resultados financeiros da Print Up.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
 component: () => <RecordsPage mode="finance" />,
});
