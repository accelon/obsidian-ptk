import {openPtk,usePtk} from "ptk/basket/openptk"
import {enableAccelon23Features} from 'ptk/basket/features'
import {TFile,Vault} from "obsidian"

export async function ptkFetch(vault:Vault,ptkfilename:string,address:string){
    address=address.replace(/:/g,'#');
    const ptk=await openPtkObsidian(vault,ptkfilename)
    if (!ptk)return ''
    const t=await ptk.fetchAddress(address);
    return t;
}
export async function openPtkObsidian(vault:Vault,filename:string){
    if (!filename.endsWith('.ptk')) filename+='.ptk';
    const file = vault.getFileByPath(filename);
      if (!file || !(file instanceof TFile)) {
        return null;
      }
      
    let ptk=usePtk(filename);
    if (!ptk) {
      const rawBytes = await vault.readBinary(file);
      ptk=await openPtk(filename,rawBytes);
    }
    if (!ptk) return;

    if (!ptk.fetchAddress) enableAccelon23Features(ptk);
    return ptk;
}
