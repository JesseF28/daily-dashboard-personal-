'use client';
import {useEffect,useRef,type ReactNode} from 'react';
import {Sparkles,X} from 'lucide-react';

export default function AssistantPopup({open,onClose,children}:{open:boolean;onClose:()=>void;children:ReactNode}){
 const panel=useRef<HTMLElement>(null);
 const close=useRef(onClose);close.current=onClose;
 useEffect(()=>{
  if(!open)return;
  const previous=document.activeElement as HTMLElement|null;
  const focus=()=>{const input=panel.current?.querySelector<HTMLTextAreaElement>('textarea');const messages=panel.current?.querySelector<HTMLElement>('.assistant-message-list');if(messages)messages.scrollTop=messages.scrollHeight;(input||panel.current)?.focus();};
  focus();
  const observer=new MutationObserver(()=>{if(panel.current?.querySelector('textarea')){focus();observer.disconnect();}});
  if(panel.current&&!panel.current.querySelector('textarea'))observer.observe(panel.current,{childList:true,subtree:true});
  const key=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();close.current();return;}
   if(event.key!=='Tab')return;
   const controls=Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],textarea:not(:disabled),input:not(:disabled),[tabindex="0"]')||[]).filter(el=>el.getClientRects().length>0);
   const first=controls[0],last=controls[controls.length-1];
   if(!first){event.preventDefault();return;}
   if(event.shiftKey&&(document.activeElement===first||document.activeElement===panel.current)){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  };
  document.addEventListener('keydown',key);
  return()=>{observer.disconnect();document.removeEventListener('keydown',key);if(previous?.isConnected)previous.focus();};
 },[open]);
 return <div className="assistant-dock-backdrop" hidden={!open} onClick={()=>close.current()}><section id="daily-life-assistant-popup" ref={panel} className="assistant-dock" role="dialog" aria-modal="true" aria-labelledby="assistant-popup-title" tabIndex={-1} onClick={e=>e.stopPropagation()}><div className="assistant-dock-top"><div><strong id="assistant-popup-title"><Sparkles size={17}/> Your AI assistant</strong><p>A little help, wherever you are.</p></div><button className="icon-button" aria-label="Close assistant" onClick={()=>close.current()}><X size={18}/></button></div>{children}</section></div>;
}
