const TimestampPrinter = require('./TimestampPrinter');
const readline = require('readline');

// 创建命令行界面
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// 创建打印机实例
const timestampPrinter = new TimestampPrinter();

// 主菜单
function showMainMenu() {
  console.log('\n=================================');
  console.log('     时间戳定时打印程序');
  console.log('=================================');
  console.log('1. 查看可用打印机');
  console.log('2. 选择系统打印机');
  console.log('3. 测试打印');
  console.log('4. 开始定时打印');
  console.log('5. 停止定时打印');
  console.log('6. 退出程序');
  console.log('=================================');
}

// 处理用户输入
function handleUserInput() {
  rl.question('请选择操作 (1-6): ', (answer) => {
    switch (answer.trim()) {
      case '1':
        showAvailablePrinters();
        break;
      case '2':
        selectSystemPrinter();
        break;
      case '3':
        testPrinter();
        break;
      case '4':
        startTimedPrinting();
        break;
      case '5':
        timestampPrinter.stopTimedPrinting();
        setTimeout(() => {
          showMainMenu();
          handleUserInput();
        }, 1000);
        break;
      case '6':
        console.log('程序已退出');
        rl.close();
        process.exit(0);
        break;
      default:
        console.log('无效选择，请重新输入');
        setTimeout(() => {
          showMainMenu();
          handleUserInput();
        }, 1000);
    }
  });
}

// 显示可用打印机
async function showAvailablePrinters() {
  console.log('\n正在扫描可用打印机...');
  await timestampPrinter.getSystemPrinters();

  setTimeout(() => {
    showMainMenu();
    handleUserInput();
  }, 2000);
}

// 选择系统打印机
async function selectSystemPrinter() {
  const printers = await timestampPrinter.getSystemPrinters();

  if (printers.length === 0) {
    console.log('未找到可用的系统打印机');
    setTimeout(() => {
      showMainMenu();
      handleUserInput();
    }, 2000);
    return;
  }

  rl.question('请输入打印机序号 (1-' + printers.length + '): ', async (input) => {
    const printerIndex = parseInt(input);

    if (isNaN(printerIndex)) {
      console.log('请输入有效的数字');
    } else if (await timestampPrinter.selectSystemPrinterByIndex(printerIndex, printers)) {
      console.log('打印机选择成功！');
    } else {
      console.log('打印机选择失败，请检查序号是否正确');
    }

    setTimeout(() => {
      showMainMenu();
      handleUserInput();
    }, 2000);
  });
}

// 测试打印
function testPrinter() {
  console.log('\n选择要测试的打印机类型:');
  console.log('1. 默认打印机');
  console.log('2. 选定的系统打印机');

  rl.question('请选择 (1-2): ', async (choice) => {
    let success = false;

    switch (choice.trim()) {
      case '1':
        success = await timestampPrinter.testPrinter(true);
        break;
      case '2':
        success = await timestampPrinter.testPrinter(false);
        break;
      default:
        console.log('无效选择');
    }

    if (success) {
      console.log('测试打印完成！');
    } else {
      console.log('测试打印失败，请检查打印机配置');
    }

    setTimeout(() => {
      showMainMenu();
      handleUserInput();
    }, 2000);
  });
}

// 开始定时打印
async function startTimedPrinting() {
  console.log('\n配置定时打印:');

  rl.question('请输入打印间隔时间（秒，默认30秒）: ', (intervalInput) => {
    const interval = parseInt(intervalInput) || 30;

    console.log('选择打印机类型:');
    console.log('1. 默认打印机');
    console.log('2. 选定的系统打印机');

    rl.question('请选择 (1-2): ', (choice) => {
      const useDefaultPrinter = choice.trim() === '1';

      timestampPrinter.startTimedPrinting(interval, useDefaultPrinter);

      console.log('\n定时打印已开始！按任意键返回主菜单...');
      rl.question('', () => {
        showMainMenu();
        handleUserInput();
      });
    });
  });
}

// 程序启动
console.log('欢迎使用时间戳定时打印程序！');
console.log('此程序支持默认打印机和系统指定打印机');

// 优雅退出处理
process.on('SIGINT', () => {
  console.log('\n正在退出程序...');
  timestampPrinter.stopTimedPrinting();
  rl.close();
  process.exit(0);
});

// 启动主菜单
showMainMenu();
handleUserInput();
