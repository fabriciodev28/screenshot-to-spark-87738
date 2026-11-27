import { describe, it, expect } from 'vitest';
import { totals, stockWeight, type ManagerData } from './domain';
const data: ManagerData = { sales: [{ id:'s', product:'Peça', value:100, date:'2026-11-01', payment:'Pix', notes:'' }], transactions: [{ id:'1',description:'Entrada',value:500,category:'Vendas',type:'income',date:'2026-11-01',payment:'Pix',notes:'' },{ id:'2',description:'Despesa',value:150,category:'Filamentos',type:'expense',date:'2026-11-02',payment:'Pix',notes:'' },{ id:'3',description:'Outro mês',value:1000,category:'Vendas',type:'income',date:'2026-10-01',payment:'Pix',notes:'' }], filaments:[{ id:'f',name:'PLA',brand:'Marca',material:'PLA',color:'Azul',weight:1250,minimum:300,cost:90 }],movements:[],settings:{name:'Print Up',email:'',phone:'',city:'',theme:'dark',alerts:true} };
describe('Regras do Print Up Manager',()=>{
 it('calcula resultado como entradas menos gastos no mês selecionado',()=>{expect(totals(data,'2026-11').result).toBe(350);});
 it('converte o estoque em gramas para quilogramas',()=>{expect(totals(data,'2026-11').weight).toBe(1.25);});
 it('calcula quantidade e valor médio de vendas do mês',()=>{expect(totals(data,'2026-11').count).toBe(1);expect(totals(data,'2026-11').average).toBe(100);});
 it('reduz automaticamente o peso disponível ao consumir',()=>{expect(stockWeight(1000,'consume',250,'Peça')).toBe(750);});
 it('adiciona a compra ao estoque',()=>{expect(stockWeight(1000,'purchase',500,'')).toBe(1500);});
 it('exige justificativa no ajuste manual',()=>{expect(()=>stockWeight(1000,'adjust',500,'')).toThrow('justificativa');expect(stockWeight(1000,'adjust',500,'Pesagem')).toBe(500);});
 it('não permite consumo acima do estoque disponível',()=>{expect(()=>stockWeight(1000,'consume',1001,'Peça')).toThrow('exceder');});
});
