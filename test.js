// 测试序号选择功能
const TimestampPrinter = require('./TimestampPrinter');

async function testIndexSelection() {
  const printer = new TimestampPrinter();

  console.log('=== 测试序号选择功能 ===');

  // 获取打印机列表
  const printers = await printer.getSystemPrinters();
  console.log(`\n找到 ${printers.length} 台打印机`);

  // 测试选择第1台打印机
  if (printers.length > 0) {
    console.log('\n测试选择第1台打印机:');
    const success = await printer.selectSystemPrinterByIndex(1);
    console.log(`选择结果: ${success}`);

    if (success) {
      console.log(`当前选择的打印机: ${printer.selectedPrinter}`);
    }
  }

  // 测试无效序号
  console.log('\n测试无效序号 (999):');
  const invalidResult = await printer.selectSystemPrinterByIndex(999);
  console.log(`选择结果: ${invalidResult}`);

  console.log('\n=== 测试完成 ===');
}

testIndexSelection().catch(console.error);
