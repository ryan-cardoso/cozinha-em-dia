"""Apply accident-prevention locks to the artifact-tool XLSX, preserving charts and values."""
import re
import sys
from zipfile import ZipFile, ZIP_DEFLATED
from copy import deepcopy
from pathlib import Path
import xml.etree.ElementTree as ET

URI = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
ET.register_namespace("", URI)
ET.register_namespace("r", REL)
ET.register_namespace("mc", "http://schemas.openxmlformats.org/markup-compatibility/2006")
NS = "{" + URI + "}"
inputs = {2:"BCDEFG",3:"BCDEFG",4:"BCDEFG",5:"BCDEFGHIJ",6:"BCDEFG",7:"BCDEFG"}

def write(src, dst):
    with ZipFile(src) as z:
        styles = ET.fromstring(z.read("xl/styles.xml"))
        xfs = styles.find(NS+"cellXfs")
        original = list(xfs)
        n = len(original)
        for xf in original:
            editable = deepcopy(xf)
            editable.set("applyProtection", "1")
            protection = editable.find(NS+"protection")
            if protection is None:
                protection = ET.SubElement(editable,NS+"protection")
            protection.set("locked","0")
            xfs.append(editable)
        xfs.set("count",str(len(xfs)))
        with ZipFile(dst,"w",compression=ZIP_DEFLATED) as d:
            for file in z.namelist():
                raw=z.read(file)
                if file=="xl/styles.xml":
                    d.writestr(file,ET.tostring(styles,encoding="utf-8"))
                    continue
                m=re.fullmatch(r"xl/worksheets/sheet([1-9])\.xml",file)
                if not m or int(m[1])==9: 
                    d.writestr(file,raw)
                    continue
                i=int(m[1]); sheet=ET.fromstring(raw); data=sheet.find(NS+"sheetData")
                for cell in data.iter(NS+"c"):
                    col,row=re.fullmatch(r"([A-Z]+)([0-9]+)",cell.get("r")).groups()
                    if (i==1 and cell.get("r") in {"C5","C23"}) or (i in inputs and col in inputs[i] and 7<=int(row)<=86):
                        cell.set("s",str(int(cell.get("s","0"))+n))
                offset=list(sheet).index(data)+1
                if len(sheet)>offset and sheet[offset].tag==NS+"sheetCalcPr":
                    offset+=1
                sheet.insert(offset,ET.Element(NS+"sheetProtection",{"sheet":"1","objects":"1","scenarios":"1"}))
                d.writestr(file,ET.tostring(sheet,encoding="utf-8"))

if __name__=="__main__":
    write(Path(sys.argv[1]),Path(sys.argv[2]))
