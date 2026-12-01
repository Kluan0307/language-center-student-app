import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { SessionGate } from '../../components/SessionGate';
import { Choice } from '../../components/Choice';
import { Card, Heading, InlineNotice, Row, Screen, SegmentedControl, StateView, textStyles } from '../../components/ui';
import { Pagination } from '../../components/Details';
import { ClassContext } from '../learning/ClassContext';
import { useStudentQuery } from '../learning/useStudentQuery';
import { validId } from '../learning/utils';
import type { Page, Receipt, Summary, Tuition } from './types';
import type { PaymentContext } from '../online/types';
import { feeLabels } from './types';
import { MoneyRow, ReceiptCard, TuitionCard } from './components';
import { TextLink } from './Links';
import { FeeOverview } from './FeeOverview';

export default function FinanceList({ mode = 'tuitions' }: { mode?: 'tuitions' | 'receipts' }) { return <SessionGate><Content mode={mode} /></SessionGate>; }
function Content({ mode }: { mode: 'tuitions' | 'receipts' }) {
  const params = useLocalSearchParams(), field = mode === 'tuitions' ? 'enrollmentId' : 'tuitionId';
  const selected = validId(params[field]), invalid = params[field] !== undefined && !selected;
  const tab = !selected && params.tab === 'history' ? 'history' : 'due';
  const [page, setPage] = useState(0), [status, setStatus] = useState('DUE');
  useEffect(() => { setPage(0); }, [tab, selected, mode, status]);
  const isFees = mode === 'tuitions' && tab === 'due';
  const query = useStudentQuery<Page<Tuition | Receipt>>(invalid ? null : '/finance/student/me/' + (isFees ? 'tuitions' : 'receipts') + '?page=' + page + '&size=20'
    + (selected ? (isFees ? '&enrollmentId=' : '&tuitionId=') + selected : '') + (isFees && status ? '&status=' + status : ''));
  const summary = useStudentQuery<Summary>(mode === 'tuitions' && !invalid && !selected && tab === 'due' ? '/finance/student/me/tuitions/summary' : null);
  const ids = isFees ? query.data?.content.map(row => row.id).join(',') : '';
  const contexts = useStudentQuery<PaymentContext[]>(ids ? '/finance/student/me/payment-contexts?tuitionIds=' + ids : null);
  function refresh() { query.reload(); summary.reload(); contexts.reload(); }
  return <Screen onRefresh={invalid ? undefined : refresh} refreshing={query.fetching || summary.fetching || contexts.fetching}>
    {invalid ? <StateView title="Đường dẫn không hợp lệ" description="Vui lòng mở lại từ lớp hoặc khoản học phí của bạn." /> : <>
      {mode === 'tuitions' && selected && <><ClassContext id={selected} /><Text style={textStyles.body}>Học phí liên quan đến lớp này. Phiếu thu được lưu trong chi tiết từng khoản.</Text>
        <TextLink title="Xem toàn bộ học phí của tôi" onPress={() => router.setParams({ enrollmentId: undefined, tab: 'due' })} /></>}
      {summary.data && <FeeOverview summary={summary.data} stale={!!summary.refreshError} onReload={summary.reload}/>}
      {summary.error && <InlineNotice title="Chưa cập nhật được tổng học phí" description="Các khoản bên dưới vẫn có thể xem riêng." action={{ title: 'Thử lại', onPress: summary.reload }} />}
      {mode === 'tuitions' && !selected && <SegmentedControl value={tab} options={[{ value: 'due', label: 'Cần đóng' }, { value: 'history', label: 'Phiếu thu' }]}
        onChange={value => router.setParams({ tab: value })} />}
      {isFees ? <Choice title="Hiển thị" value={status} options={[{ value: 'DUE', label: 'Khoản cần xử lý' }, { value: '', label: 'Tất cả khoản học phí' }, ...Object.entries(feeLabels).map(([value, label]) => ({ value, label }))]} onChange={setStatus} />
        : <Heading title={selected ? 'Phiếu thu của khoản học phí' : 'Phiếu thu đã ghi nhận'} subtitle="Bao gồm thanh toán trực tuyến và tiền đóng tại trung tâm." />}
      {mode === 'tuitions' && !selected && <Card><Row title="Giao dịch online" description="Kiểm tra phiên đang chờ và các lần thanh toán VNPAY" icon="swap-horizontal-outline" onPress={() => router.push('/payment-orders')} /></Card>}
      {query.loading ? <StateView loading title="Đang tải dữ liệu" description="Vui lòng chờ." /> : <>
        {query.refreshError && <InlineNotice tone="warning" title={isFees?'Các khoản học phí chưa được cập nhật':'Phiếu thu chưa được cập nhật'} description="Danh sách đang hiển thị là lần tải trước. Thử cập nhật để kiểm tra thông tin mới." action={{title:'Cập nhật danh sách',onPress:refresh}}/>}
        {query.error && <InlineNotice tone="warning" title="Chưa cập nhật được dữ liệu" description="Thông tin đang hiển thị, nếu có, là lần tải gần nhất." action={{ title: 'Thử lại', onPress: refresh }} />}
        {(contexts.error || contexts.refreshError) && <InlineNotice title="Chưa kiểm tra được điều kiện thanh toán" description="Mở chi tiết khoản học phí để kiểm tra lại." action={{title:'Kiểm tra điều kiện thanh toán',onPress:contexts.reload}}/>}
        {query.data && <>{query.refreshing && <Text style={textStyles.body}>Đang cập nhật…</Text>}
          {!query.data.content.length && <StateView title={isFees ? 'Không có khoản học phí phù hợp' : 'Chưa có phiếu thu'} description={isFees ? 'Bạn có thể chọn Tất cả khoản học phí để xem thêm.' : 'Phiếu thu xuất hiện khi khoản tiền được trung tâm ghi nhận.'} icon={isFees ? 'wallet-outline' : 'receipt-outline'} />}
          {query.data.content.map(row => isFees ? <TuitionCard key={row.id} tuition={row as Tuition} context={contexts.data?.find(c => c.tuitionId === row.id)} stale={!!query.refreshError || !!contexts.refreshError || contexts.fetching} /> : <ReceiptCard key={row.id} receipt={row as Receipt} />)}
          <Pagination page={page} totalPages={query.data.totalPages} onChange={setPage} />
        </>}
      </>}
    </>}
  </Screen>;
}
