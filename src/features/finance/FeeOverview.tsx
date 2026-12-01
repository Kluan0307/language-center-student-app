import {Text} from 'react-native';
import {Card,InlineNotice,textStyles} from '../../components/ui';
import {MoneyRow} from './components';
import type {Summary} from './types';
import {feeSummaryState} from './presentation';

export function FeeOverview({summary,stale=false,onReload}:{summary:Summary;stale?:boolean;onReload:()=>void}) {
  const state=feeSummaryState(summary);
  return <Card>
    <MoneyRow title="Tổng còn phải đóng" value={state==='review'?null:summary.outstanding} currency={summary.currency}/>
    {stale ? <InlineNotice tone="warning" title="Số dư chưa được cập nhật" description="Đây là thông tin đã tải trước đó. Kiểm tra lại trước khi quyết định thanh toán." action={{title:'Cập nhật số dư',onPress:onReload}}/>
      : state==='review' ? <InlineNotice tone="warning" title="Tổng học phí đang được xác minh" description="Bạn vẫn có thể kiểm tra từng khoản bên dưới."/>
      : <Text style={textStyles.label}>{state==='clear'?'Không còn học phí phải đóng':summary.overdueCount>0?summary.overdueCount+' khoản quá hạn':'Kiểm tra hạn đóng của từng khoản bên dưới'}</Text>}
    <Text style={textStyles.body}>Tổng hợp toàn bộ học phí đang có hiệu lực của bạn.</Text>
    <Text style={textStyles.body}>Phiếu thu xác nhận khoản tiền đã ghi nhận. Giao dịch online giúp kiểm tra các lần thanh toán qua VNPAY.</Text>
  </Card>;
}
