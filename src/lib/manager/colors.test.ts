import { describe, expect, it } from 'vitest';
import { filamentColor } from './colors';

const css = (name: string) => filamentColor(name).css;

describe('cores dos filamentos', () => {
  it('reconhece as cores básicas, ignorando maiúsculas e acentos', () => {
    expect(filamentColor('Azul')).toEqual({ css: '#2563eb', known: true });
    expect(css('AZUL')).toBe(css('azul'));
    expect(css('Vermelho')).toBe('#dc2626');
    expect(css('  branco  ')).toBe('#f5f5f5');
    expect(css('Limão')).toBe(css('limao')); // acento
    expect(css('Preta')).toBe(css('Preto')); // feminino
  });

  it('todas as cores dos filamentos de demonstração têm amostra', () => {
    for (const name of ['Azul', 'Branco', 'Preto', 'Transparente', 'Verde', 'Cinza']) expect(filamentColor(name).known, name).toBe(true);
  });

  it('usa a cor principal quando o nome tem complemento', () => {
    expect(css('Azul elétrico')).toBe(css('Azul'));
    expect(css('Preto fosco')).toBe(css('Preto'));
    expect(css('Silk Dourado')).toBe(css('Dourado'));
  });

  it('nomes específicos vencem os genéricos (verde-água não é verde, azul-marinho não é azul)', () => {
    expect(css('Verde-água')).toBe('#5eead4');
    expect(css('Verde limão')).toBe('#84cc16');
    expect(css('Azul marinho')).toBe('#1e3a8a');
    expect(css('Verde-água')).not.toBe(css('Verde'));
  });

  it('claro e escuro clareiam e escurecem a cor base', () => {
    const brightness = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
    expect(brightness(css('Verde claro'))).toBeGreaterThan(brightness(css('Verde')));
    expect(brightness(css('Verde escuro'))).toBeLessThan(brightness(css('Verde')));
    expect(css('Azul claro')).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('aceita um código de cor digitado (#rrggbb ou #rgb)', () => {
    expect(css('#ff8800')).toBe('#ff8800');
    expect(css('Laranja queimado #FF8800')).toBe('#ff8800');
    expect(css('#f80')).toBe('#ff8800');
  });

  it('transparente e multicolor têm amostras próprias', () => {
    expect(css('Transparente')).toContain('repeating-conic-gradient');
    expect(css('Cristal')).toBe(css('Transparente'));
    expect(css('Multicolor')).toContain('conic-gradient');
    expect(css('Arco-íris')).toBe(css('Multicolor'));
  });

  it('nome desconhecido ou vazio não inventa cor', () => {
    expect(filamentColor('Xyzzy')).toEqual({ css: '', known: false });
    expect(filamentColor('')).toEqual({ css: '', known: false });
    expect(filamentColor('   ')).toEqual({ css: '', known: false });
  });
});
