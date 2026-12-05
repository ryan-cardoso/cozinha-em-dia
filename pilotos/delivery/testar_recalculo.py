"""Recalculate synthetic XLSX copies in LibreOffice and check real formula outputs."""
import tempfile, subprocess, shutil, unittest
from pathlib import Path
from openpyxl import load_workbook
HOME=Path(__file__).resolve().parent
FILE=HOME/'Delivery_em_Dia_Demonstracao.xlsx'

class Recalculo(unittest.TestCase):
    def check(self,edit,expect):
        with tempfile.TemporaryDirectory(prefix='qa-delivery-') as folder:
            tmp=Path(folder); target=tmp/'original.xlsx'; out=tmp/'calc';out.mkdir()
            if edit:
                workbook=load_workbook(FILE)
                for sheet,cell,value in edit: workbook[sheet][cell]=value
                workbook.save(target);workbook.close()
            else:shutil.copy2(FILE,target)
            r=subprocess.run(['soffice','-env:UserInstallation='+(tmp/'perfil').as_uri(),'--headless','--convert-to','xlsx','--outdir',str(out),str(target)],text=True,capture_output=True,timeout=45)
            self.assertEqual(r.returncode,0,r.stderr)
            workbook=load_workbook(out/target.name,data_only=True,read_only=True)
            self.addCleanup(workbook.close)
            for sheet,cell,value in expect:self.assertAlmostEqual(workbook[sheet][cell].value,value, places=7,msg=f'{sheet}!{cell}')
            bad=[(s.title,c.coordinate,c.value) for s in workbook for row in s for c in row if c.data_type=='e']
            self.assertEqual(bad,[])
    def test_base_combo_baixa_estoque_e_separa_caixa(self):
        self.check([], [('Painel','C7',2*25.9+19.9),('Painel','C8',30+19.9),('Painel','C9',2*25.9-30),
                        ('Insumos','I8',3*150),('Insumos','J8',3000-3*150),('Produtos','I9',19.14)])
    def test_compra_alimenta_ficha_e_preco(self):
        self.check([('Compras','E7',60)], [('Painel','C10',76),('Insumos','K8',(2000*.035+60)/3000),
                                         ('Produtos','I9',20.39),('Insumos','J8',2550)])
    def test_recebimento_parcial_nao_muda_venda_nem_estoque(self):
        self.check([('Recebimentos','D7',40)], [('Painel','C7',71.7),('Painel','C8',59.9),
                                              ('Painel','C9',11.8),('Insumos','J8',2550)])
    def test_cancelamento_desfaz_baixa_e_destaca_recebimento(self):
        self.check([('Vendas','H7','Cancelada')], [('Painel','C7',19.9),('Painel','C8',19.9),
                                                   ('Painel','C9',0),('Painel','C12',1),
                                                   ('Insumos','I8',150),('Insumos','J8',2850)])
if __name__=='__main__':unittest.main()
