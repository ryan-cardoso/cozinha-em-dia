"""Test saved formulas through LibreOffice Calc. Tests never edit the source workbook."""
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from datetime import datetime
from openpyxl import load_workbook

SRC = Path(os.environ.get("ELOVINZE_XLSX", Path(__file__).with_name("Gestao_Comercial_base.xlsx")))

class TestPlanilha(unittest.TestCase):
    def check(self, patches, expected, scan=False):
        with tempfile.TemporaryDirectory(prefix="recalcular-") as tmp:
            folder = Path(tmp)
            f = folder/"cenario.xlsx"
            # Saving the disposable scenarios through openpyxl discards all cached results.
            w = load_workbook(SRC)
            for sheet, cell, value in patches:
                w[sheet][cell] = value
            w.save(f)
            w.close()
            result = folder/"calculado"
            result.mkdir()
            process = subprocess.run(["soffice", "-env:UserInstallation="+(folder/"perfil").as_uri(), "--headless",
                "--convert-to", "xlsx", "--outdir", str(result), str(f)], capture_output=True, text=True, timeout=70)
            self.assertTrue((result/f.name).is_file(), process.stdout+process.stderr)
            w=load_workbook(result/f.name, data_only=True)
            try:
                for sheet, cell, desired in expected:
                    got=w[sheet][cell].value
                    self.assertEqual(got, desired, f"{sheet}!{cell}")
                if scan:
                    self.assertFalse([(s.title,c.coordinate,c.value) for s in w for row in s for c in row if c.data_type=="e"])
            finally:
                w.close()

    def test_base(self):
        self.check([], [("Painel","C8",136),("Painel","C9",48),("Painel","C10",32),("Painel","C11",56),
                        ("Painel","C12",76),("Painel","C13",12),("Painel","C15",60),("Painel","C16",20),
                        ("Painel","C20",0),("Painel","C22",164),("Produtos","I7",8),("Produtos","I8",8),
                        ("Produtos","I9",8),("Produtos","K7","K:001"),("Produtos","K8","K:1"),
                        ("Vendas","R7","Parcial"),("Painel","B26","Sabonete Suave")], scan=True)
    def test_pagar_resto(self):
        self.check([("Caixa",c+"10",v) for c,v in zip("BCDEFG",["CX04",datetime(2026,12,5),"Recebimento","V001",60,"PIX"])],
                   [("Painel","C8",136),("Painel","C12",136),("Painel","C15",0),("Produtos","I7",8),("Vendas","R7","Quitada")])
    def test_custo_historico(self):
        self.check([("Produtos","E7",90)],[("Painel","C9",48),("Painel","C11",56),("Vendas","M7",36)])
    def test_cancelar_sem_apagar_pagamento(self):
        self.check([("Vendas","J7","Cancelada")],[("Painel","C8",36),("Painel","C12",76),("Painel","C15",0),("Painel","C17",40),("Produtos","I7",10)])
    def test_estorno_efetivo(self):
        edits=[("Vendas","J7","Cancelada")]+[("Caixa",c+"10",v) for c,v in zip("BCDEFG",["CX04",datetime(2026,12,5),"Estorno","V001",40,"PIX"])]
        self.check(edits,[("Painel","C12",76),("Painel","C13",52),("Painel","C17",0),("Vendas","R7","Cancelada")])
    def test_corte_janeiro(self):
        edits=[("Caixa",c+"10",v) for c,v in zip("BCDEFG",["CX04",datetime(2027,1,1),"Recebimento","V001",60,"PIX"])]
        self.check(edits,[("Painel","C12",76),("Painel","C15",60)])
        self.check(edits+[("Painel","C5",datetime(2027,1,1))],[("Painel","C8",0),("Painel","C12",60),("Painel","C15",0),("Painel","C22",224)])
    def test_duplicata_e_orfao(self):
        self.check([("Caixa","B8","CX01"),("Caixa","E9","D099")],
                   [("Caixa","H7","Revisar ID"),("Caixa","H8","Revisar ID"),("Caixa","H9","Origem inválida"),
                    ("Painel","C12",0),("Painel","C13",0),("Painel","C20",3)])
    def test_estoque_negativo(self):
        self.check([("Vendas","F7",13)],[("Produtos","I7",-3),("Produtos","J7","Saldo negativo"),("Painel","C19",1)])
    def test_saldo_inicial_ausente(self):
        self.check([("Painel","C23",None)],[("Painel","C22","Informe o saldo inicial"),("Painel","C14",64)])

if __name__=="__main__":
    unittest.main(verbosity=2)
