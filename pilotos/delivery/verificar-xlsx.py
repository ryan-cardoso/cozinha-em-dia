"""Verifica a estrutura e os valores gravados; não é um motor de recálculo do Excel."""
import argparse
import math
from pathlib import Path
from zipfile import ZipFile

from openpyxl import load_workbook

HERE = Path(__file__).resolve().parent
TABS = ['Guia', 'Painel', 'Insumos', 'Compras', 'Ficha', 'Produtos', 'Combos', 'Vendas', 'Recebimentos']
BASE = {'Painel': {'C7':71.7,'C8':49.9,'C9':21.8,'C10':61},
        'Insumos': {'I8':450,'J8':2550,'J10':2700,'K8':115/3000},
        'Produtos': {'H9':11.483333333333,'I9':19.14}}
SCENARIOS = {
    'cancel': {'Painel': {'C7':19.9,'C8':19.9,'C9':0},'Insumos':{'I8':150,'J10':3000},'Recebimentos':{'F7':'Conferir estorno'}},
    'purchase': {'Insumos':{'K8':145/3000,'J8':2550},'Produtos':{'I9':21.64},'Painel':{'C9':21.8}},
    'receipt': {'Painel':{'C8':71.7,'C9':0},'Insumos':{'I8':450}},
    'bad-id': {'Vendas':{'M7':'ID duplicado'},'Painel':{'C7':0,'C8':0},'Insumos':{'I8':0}},
    'combo-qty': {'Insumos':{'I10':600},'Produtos':{'H9':13.883333333333},'Painel':{'C7':71.7}},
    'bad-combo': {'Combos':{'H9':'Combo e produto simples'},'Ficha':{'I13':'Use produto simples'},'Insumos':{'I8':450,'I10':300},'Painel':{'C7':71.7}},
}

def validate(path, expected):
    with ZipFile(path) as z:
        assert z.testzip() is None, f'ZIP inválido: {path.name}'
        assert not any('externalLink' in name or 'vbaProject' in name for name in z.namelist())
    f = load_workbook(path)
    c = load_workbook(path, data_only=True)
    assert f.sheetnames == TABS
    assert f['Insumos']['K7'].data_type == 'f'
    assert f['Vendas']['L46'].data_type == 'f'
    assert f['Vendas']['C7'].data_type == 'd'
    assert f['Vendas'].freeze_panes == 'A7'
    assert len(f['Vendas'].data_validations.dataValidation) >= 2
    for s in c:
        errs = [(cell.coordinate,cell.value) for row in s.iter_rows() for cell in row if cell.data_type == 'e']
        assert not errs, f'{path.name}/{s.title}: {errs}'
    checked = 0
    for sheet, values in expected.items():
        for address, value in values.items():
            actual = c[sheet][address].value
            if isinstance(value, str):
                ok = actual == value
            else:
                ok = isinstance(actual, (int,float)) and math.isclose(actual,value,rel_tol=1e-9,abs_tol=1e-9)
            assert ok, f'{path.name}/{sheet}!{address} = {actual!r}; esperado {value!r}'
            checked += 1
    print(f'OK {path.name}: {checked} valores conferidos, sem erros armazenados')
    return checked

if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--scenarios',action='store_true',help='Verifica também as cópias geradas com --scenario.')
    a = p.parse_args()
    checks=validate(HERE/'Delivery_em_Dia_Demonstracao.xlsx',BASE)
    if a.scenarios:
        for scenario,expected in SCENARIOS.items():
            checks+=validate(HERE/f'teste-{scenario}.xlsx',expected)
    print(f'Total: {checks} valores de controle')
