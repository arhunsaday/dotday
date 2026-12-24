"use client"

import {useEffect, useRef} from "react"
import {toast} from "sonner"
import {useLocale} from "./locale"
import {beforeRefresh} from "@/lib/pwa-refresh"

type InstallPrompt = Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>}
const INSTALL="dotday-install"
const UPDATE="dotday-update"
const DISMISSED="dotday-install-dismissed"
const WEEK=7*24*60*60*1000
const CHECK_INTERVAL=30*60*1000
function standalone(){return window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & {standalone?:boolean}).standalone)}
function dismissed(){try{return Date.now()-Number(localStorage.getItem(DISMISSED)??0)<WEEK}catch{return false}}
function suppress(){try{localStorage.setItem(DISMISSED,String(Date.now()))}catch{/* storage unavailable */}}

export function PwaPrompts(){
  const {locale,t}=useLocale()
  const translate=useRef(t)
  useEffect(()=>{translate.current=t},[t])
  useEffect(()=>{
    let active=true
    let checking=false
    let lastCheck=0
    let registration:ServiceWorkerRegistration|undefined
    let applying=false
    let timer:ReturnType<typeof setTimeout>|undefined
    let installEvent:InstallPrompt|undefined
    const l=()=>translate.current
    const hideInstall=()=>toast.dismiss(INSTALL)
    function offerInstall(event?:InstallPrompt){
      if(standalone()||dismissed())return
      if(event)installEvent=event
      const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)
      if(!installEvent&&!ios)return
      const tr=l()
      toast(tr("Installer Dotday","Install Dotday"),{id:INSTALL,duration:Infinity,
        description:installEvent?tr("Accède à ton journal depuis l’écran d’accueil.","Open your journal from your home screen."):tr("Dans Safari : Partager → Sur l’écran d’accueil.","In Safari: Share → Add to Home Screen."),
        action:installEvent?{label:tr("Installer","Install"),onClick:()=>{const prompt=installEvent;installEvent=undefined;if(prompt)void prompt.prompt().then(()=>prompt.userChoice).then(hideInstall).catch(()=>{})}}:undefined,
        cancel:{label:tr("Plus tard","Later"),onClick:suppress},onDismiss:suppress})
    }
    function offerUpdate(){
      if(!active||!registration?.waiting||!navigator.serviceWorker.controller)return
      const tr=l()
      toast(tr("Mise à jour disponible","Update available"),{id:UPDATE,duration:Infinity,
        description:tr("Une nouvelle version de Dotday est prête.","A new version of Dotday is ready."),
        action:{label:tr("Actualiser","Update"),onClick:()=>{void applyUpdate()}},
        cancel:{label:tr("Plus tard","Later"),onClick:()=>{}}})
    }
    async function applyUpdate(){
      if(applying)return
      applying=true
      if(!await beforeRefresh()){
        applying=false
        toast.error(l()("Enregistre tes changements avant d’actualiser.","Save your changes before updating."))
        offerUpdate()
        return
      }
      if(registration?.waiting){registration.waiting.postMessage({type:"SKIP_WAITING"});timer=setTimeout(()=>{applying=false;offerUpdate()},8000)}
      else window.location.reload()
    }
    function controller(){if(applying){if(timer)clearTimeout(timer);window.location.reload()}}
    function onInstall(e:Event){e.preventDefault();offerInstall(e as InstallPrompt)}
    function updateFound(){const worker=registration?.installing;worker?.addEventListener("statechange",()=>{if(worker.state==="installed")offerUpdate()})}
    async function check(){
      if(!registration||checking||document.visibilityState==="hidden"||Date.now()-lastCheck<CHECK_INTERVAL)return
      checking=true;lastCheck=Date.now()
      try{await registration.update();offerUpdate()}catch{/* offline */}finally{checking=false}
    }
    window.addEventListener("beforeinstallprompt",onInstall)
    window.addEventListener("appinstalled",hideInstall)
    const installTimer=setTimeout(()=>offerInstall(),2500)
    if("serviceWorker" in navigator){
      navigator.serviceWorker.addEventListener("controllerchange",controller)
      // Registration is idempotent and also enables notification subscriptions on iOS.
      void navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"}).then(reg=>{
        if(!active)return
        registration=reg;reg.addEventListener("updatefound",updateFound);updateFound();offerUpdate()
        lastCheck=Date.now()
        window.addEventListener("focus",check);document.addEventListener("visibilitychange",check)
      }).catch(()=>{})
    }
    return ()=>{active=false;clearTimeout(installTimer);if(timer)clearTimeout(timer);window.removeEventListener("beforeinstallprompt",onInstall);window.removeEventListener("appinstalled",hideInstall);navigator.serviceWorker?.removeEventListener("controllerchange",controller);registration?.removeEventListener("updatefound",updateFound);window.removeEventListener("focus",check);document.removeEventListener("visibilitychange",check)}
  },[locale])
  return null
}
