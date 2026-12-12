import { primeManagerPage } from '@/lib/manager/queries';
import { ApiPage } from '@/components/manager/api-page';
import { createFileRoute } from '@tanstack/react-router';
import { SettingsPage } from '@/components/manager/settings';
export const Route = createFileRoute('/configuracoes')({
 loader: ({ context }) => primeManagerPage(context.queryClient, 'settings'),
 head: () => ({ meta: [{ title: 'Configurações | Print Up Manager' }, { name: 'description', content: 'Informações da loja e preferências do Print Up Manager.' }, { property: 'og:title', content: 'Configurações | Print Up Manager' }, { property: 'og:description', content: 'Informações da loja e preferências do Print Up Manager.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
 component: () => <ApiPage><SettingsPage/></ApiPage>,
});
