const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,imports={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,AbortController,Uint8Array,require:name=>{if(name in imports)return imports[name];throw Error('Unexpected import '+name);}});return exports;}
const {orderPresentation,feeSummaryState,tuitionAction}=load('src/features/finance/presentation.ts');
const {createTransferGuard}=load('src/features/documents/transfer.ts');
test('MB4 success without receipt is never described as an existing receipt',()=>{
  assert.match(orderPresentation({state:'SUCCEEDED',receiptId:null,reviewRequired:false}).label,/chờ phiếu thu/);
  assert.equal(orderPresentation({state:'SUCCEEDED',receiptId:12,reviewRequired:false}).label,'Đã ghi nhận phiếu thu');
  assert.equal(orderPresentation({state:'SUCCEEDED',receiptId:12,reviewRequired:true}).tone,'warning');
});
test('MB4 pending, failed, expired and unknown states never imply money received',()=>{
  for(const state of ['PENDING','FAILED','EXPIRED','CREATED','UNRECOGNIZED']){
    const result=orderPresentation({state,receiptId:null,reviewRequired:false});assert.notEqual(result.tone,'success');assert.doesNotMatch(result.label,/ghi nhận phiếu thu/);
  }
});
test('MB4 unknown balance stays unknown rather than showing no debt',()=>{
  for(const summary of [{coverageComplete:false,outstanding:'0.00'},{coverageComplete:true,outstanding:null},{coverageComplete:true,outstanding:'invalid'}])assert.equal(feeSummaryState(summary),'review');
  assert.equal(feeSummaryState({coverageComplete:true,outstanding:'0.00'}),'clear');
  assert.equal(feeSummaryState({coverageComplete:true,outstanding:'0.01'}),'due');
  assert.equal(feeSummaryState({coverageComplete:true,outstanding:'9007199254740993.00'}),'due');
});
test('MB4 stale payment eligibility offers inspection instead of a payment claim',()=>{
  assert.equal(tuitionAction({action:'PAY'}),'Thanh toán');
  assert.equal(tuitionAction({action:'PAY'},true),'Xem chi tiết');
  assert.equal(tuitionAction({action:'RESUME'}),'Xem giao dịch đang chờ');
  assert.equal(tuitionAction(undefined),'Xem chi tiết');
});
test('MB5 double download is blocked until the original operation finishes',()=>{
  const guard=createTransferGuard(),first=guard.begin();assert.ok(first);assert.equal(guard.begin(),null);guard.finish(first);assert.ok(guard.begin());
});
test('MB5 leaving the screen aborts a download and prevents sharing its late response',()=>{
  const guard=createTransferGuard(),first=guard.begin();guard.cancel();assert.equal(first.signal.aborted,true);assert.equal(guard.current(first),false);
});
test('MB5 completion from a previous screen cannot unlock a newer download',()=>{
  const guard=createTransferGuard(),first=guard.begin();guard.cancel();const next=guard.begin();guard.finish(first);assert.equal(guard.current(next),true);assert.equal(guard.begin(),null);guard.finish(next);assert.ok(guard.begin());
});
test('MB5 cancelled native preparation cannot write a file or open a share sheet',async()=>{
  let available,writes=0,shares=0;
  const ready=new Promise(resolve=>{available=resolve;});
  const downloads=load('src/features/documents/downloads.ts',{
    'react-native':{Platform:{OS:'android'}},
    'expo-file-system':{Directory:class{create(){}},File:class{write(){writes++;}},Paths:{cache:'cache'}},
    'expo-sharing':{isAvailableAsync:()=>ready,shareAsync:async()=>{shares++;}},
    'expo-crypto':{randomUUID:()=> 'synthetic-file'},
  });
  const controller=new AbortController();
  const result=downloads.shareDocument(new ArrayBuffer(3),'lesson.pdf','application/pdf',controller.signal);
  await new Promise(resolve=>setImmediate(resolve));controller.abort();available(true);
  await assert.rejects(result,/Đã hủy/);assert.equal(writes,0);assert.equal(shares,0);
});
