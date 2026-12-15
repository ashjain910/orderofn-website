import{r as p}from"./react-a01d3528.js";var $={exports:{}},V={};/**
 * @license React
 * use-sync-external-store-shim.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var i=p;function h(e,u){return e===u&&(e!==0||1/e===1/u)||e!==e&&u!==u}var j=typeof Object.is=="function"?Object.is:h,w=i.useState,R=i.useEffect,D=i.useLayoutEffect,O=i.useDebugValue;function z(e,u){var t=u(),a=w({inst:{value:t,getSnapshot:u}}),r=a[0].inst,n=a[1];return D(function(){r.value=t,r.getSnapshot=u,m(r)&&n({inst:r})},[e,t,u]),R(function(){return m(r)&&n({inst:r}),e(function(){m(r)&&n({inst:r})})},[e]),O(t),t}function m(e){var u=e.getSnapshot;e=e.value;try{var t=u();return!j(e,t)}catch{return!0}}function I(e,u){return u()}var M=typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"?I:z;V.useSyncExternalStore=i.useSyncExternalStore!==void 0?i.useSyncExternalStore:M;$.exports=V;var A=$.exports,_={};/**
 * @license React
 * use-sync-external-store-with-selector.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var s=p;function g(e,u){return e===u&&(e!==0||1/e===1/u)||e!==e&&u!==u}var G=typeof Object.is=="function"?Object.is:g,L=s.useSyncExternalStore,W=s.useRef,k=s.useEffect,x=s.useMemo,C=s.useDebugValue;_.useSyncExternalStoreWithSelector=function(e,u,t,a,r){var n=W(null);if(n.current===null){var f={hasValue:!1,value:null};n.current=f}else f=n.current;n=x(function(){function S(o){if(!E){if(E=!0,v=o,o=a(o),r!==void 0&&f.hasValue){var c=f.value;if(r(c,o))return d=c}return d=o}if(c=d,G(v,o))return c;var b=a(o);return r!==void 0&&r(c,b)?(v=o,c):(v=o,d=b)}var E=!1,v,d,y=t===void 0?null:t;return[function(){return S(u())},y===null?void 0:function(){return S(y())}]},[u,t,a,r]);var l=L(e,n[0],n[1]);return k(function(){f.hasValue=!0,f.value=l},[l]),C(l),l};export{A as s};
