import React,{useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import {EditLanding} from "@/app/edit/_components/EditLanding";
import {Chrome} from "./chrome";
import {Detail} from "./detail";
import Library from "./library";
import {readRoute} from "./routing";

function App(){
  const [route,setRoute]=useState(readRoute);
  const {tab,asset,member,params}=route;
  useEffect(()=>{
    const update=()=>{
      const next=readRoute();
      if(next.asset || asset || next.tab!==tab) window.scrollTo(0,0);
      setRoute(next);
    };
    window.addEventListener("hashchange",update);
    return ()=>window.removeEventListener("hashchange",update);
  },[tab,asset]);
  function onBack(){
    params.delete("variant");
    params.delete("tab");
    location.hash="#/"+tab+(params.size?"?"+params:"");
  }
  return <>
    <Chrome tab={tab} detail={Boolean(asset)}/>
    <div className="ListingsWorkspace-module-scss-module__RD0acG__workspace">
      <div className="ListingsWorkspace-module-scss-module__RD0acG__content">
        <div style={{opacity:1}}>
          {asset ? <Detail key={asset.id+member.key} tab={tab} asset={asset} member={member} onBack={onBack}/> : tab==="library" ? <Library/> : <EditLanding/>}
        </div>
      </div>
    </div>
  </>;
}
createRoot(document.getElementById("editor")).render(<App/>);
