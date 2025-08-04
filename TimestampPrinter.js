const { exec } = require('child_process');

class TimestampPrinter {
  constructor() {
    this.selectedPrinter = null;
    this.printInterval = null;
    this.intervalTime = 30000; // 默认30秒打印一次

    // 启动时清理旧的临时文件
    this.cleanupOldTempFiles();
  }

  // 清理旧的临时文件
  cleanupOldTempFiles() {
    const fs = require('fs');
    const path = require('path');

    try {
      const files = fs.readdirSync(__dirname);
      const tempFiles = files.filter(file => file.startsWith('temp_print_') && file.endsWith('.txt'));

      tempFiles.forEach(file => {
        const filePath = path.join(__dirname, file);
        try {
          fs.unlinkSync(filePath);
          console.log(`清理旧临时文件: ${file}`);
        } catch (error) {
          // 忽略删除失败的文件
        }
      });
    } catch (error) {
      // 忽略清理过程中的错误
    }
  }

  // 获取系统打印机列表（使用PowerShell）
  async getSystemPrinters() {
    return new Promise((resolve, reject) => {
      const command = 'Get-Printer | Select-Object Name, DriverName, PrinterStatus | ConvertTo-Json';

      exec(`powershell.exe -Command "${command}"`, (error, stdout, stderr) => {
        if (error) {
          console.error('获取打印机列表失败:', error.message);
          resolve([]);
          return;
        }

        try {
          const printers = JSON.parse(stdout);
          const printerList = Array.isArray(printers) ? printers : [printers];

          console.log('可用的系统打印机:');
          printerList.forEach((p, index) => {
            console.log(`${index + 1}. ${p.Name} - ${p.PrinterStatus || '状态未知'}`);
          });

          resolve(printerList);
        } catch (parseError) {
          console.error('解析打印机列表失败:', parseError.message);
          resolve([]);
        }
      });
    });
  }

  // 选择系统打印机（通过序号）
  async selectSystemPrinterByIndex(printerIndex, printerList = null) {
    // 如果没有提供打印机列表，则获取
    const printers = printerList || await this.getSystemPrinters();

    if (printerIndex < 1 || printerIndex > printers.length) {
      console.error(`无效的打印机序号: ${printerIndex}，请输入1-${printers.length}之间的数字`);
      return false;
    }

    const selectedPrinter = printers[printerIndex - 1];
    this.selectedPrinter = selectedPrinter.Name;
    console.log(`已选择打印机: ${this.selectedPrinter}`);
    return true;
  }

  // 选择系统打印机（通过名称，保持向后兼容）
  async selectSystemPrinter(printerName) {
    const printers = await this.getSystemPrinters();
    const selectedPrinter = printers.find(p => p.Name === printerName);

    if (selectedPrinter) {
      this.selectedPrinter = selectedPrinter.Name;
      console.log(`已选择打印机: ${this.selectedPrinter}`);
      return true;
    } else {
      console.error(`未找到打印机: ${printerName}`);
      return false;
    }
  }

  // 使用系统打印机打印时间戳（使用PowerShell）
  async printTimestampSystem() {
    if (!this.selectedPrinter) {
      console.error('未选择系统打印机');
      return false;
    }

    return new Promise((resolve) => {
      const now = new Date();
      const timestamp = now.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'Asia/Shanghai'
      });

      const printContent = `
================================================
               时间戳打印记录
================================================
打印时间: ${timestamp}
Unix时间戳: ${Math.floor(now.getTime() / 1000)}
毫秒时间戳: ${now.getTime()}
================================================
              定时打印程序
================================================
`.trim();

      // 创建临时文件并打印 - 使用当前时间戳作为文件名
      const fs = require('fs');
      const path = require('path');
      const timeStamp = now.getTime();
      const tempFile = path.join(__dirname, `temp_print_${timeStamp}.txt`);

      fs.writeFileSync(tempFile, printContent, 'utf8');

      // 使用更安全的PowerShell命令构造方式
      const escapedTempFile = tempFile.replace(/\\/g, '\\\\');
      const escapedPrinterName = this.selectedPrinter.replace(/'/g, "''");

      // 使用PowerShell的-Command参数和Base64编码来避免特殊字符问题
      const psCommand = `Get-Content -LiteralPath '${escapedTempFile}' | Out-Printer -Name '${escapedPrinterName}'`;
      const encodedCommand = Buffer.from(psCommand, 'utf16le').toString('base64');

      exec(`powershell.exe -EncodedCommand ${encodedCommand}`, (error, stdout, stderr) => {
        // 清理临时文件
        try {
          fs.unlinkSync(tempFile);
        } catch (cleanupError) {
          console.warn('清理临时文件失败:', cleanupError.message);
        }

        if (error) {
          console.error('系统打印失败:', error.message);
          // 如果Base64方法失败，尝试简单的转义方法
          this.fallbackPrint(tempFile, this.selectedPrinter, timestamp, resolve);
        } else {
          console.log(`✓ 系统打印成功 - ${timestamp}`);
          resolve(true);
        }
      });
    });
  }

  // 打印到默认打印机（简化版本）
  async printToDefault() {
    return new Promise((resolve) => {
      const now = new Date();
      const timestamp = now.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'Asia/Shanghai'
      });

      const printContent = `
================================================
               时间戳打印记录
================================================
打印时间: ${timestamp}
Unix时间戳: ${Math.floor(now.getTime() / 1000)}
毫秒时间戳: ${now.getTime()}
================================================
              定时打印程序
================================================
`.trim();

      // 创建临时文件并打印到默认打印机 - 使用当前时间戳作为文件名
      const fs = require('fs');
      const path = require('path');
      const timeStamp = now.getTime();
      const tempFile = path.join(__dirname, `temp_print_${timeStamp}.txt`);

      fs.writeFileSync(tempFile, printContent, 'utf8');

      const printCommand = `Get-Content '${tempFile}' | Out-Printer`;

      exec(`powershell.exe -Command "${printCommand}"`, (error, stdout, stderr) => {
        // 清理临时文件
        try {
          fs.unlinkSync(tempFile);
        } catch (cleanupError) {
          console.warn('清理临时文件失败:', cleanupError.message);
        }

        if (error) {
          console.error('默认打印机打印失败:', error.message);
          resolve(false);
        } else {
          console.log(`✓ 默认打印机打印成功 - ${timestamp}`);
          resolve(true);
        }
      });
    });
  }

  // 备用打印方法
  fallbackPrint(tempFile, printerName, timestamp, resolve) {
    const fs = require('fs');

    // 重新创建临时文件（如果被删除了）
    if (!fs.existsSync(tempFile)) {
      const printContent = `
================================================
               时间戳打印记录
================================================
打印时间: ${timestamp}
Unix时间戳: ${Math.floor(Date.now() / 1000)}
毫秒时间戳: ${Date.now()}
================================================
              定时打印程序
================================================
`.trim();
      fs.writeFileSync(tempFile, printContent, 'utf8');
    }

    // 使用简单的命令行方式
    const { exec } = require('child_process');
    const simpleCommand = `type "${tempFile}" | print /d:"${printerName}"`;

    exec(simpleCommand, (error, stdout, stderr) => {
      // 清理临时文件
      try {
        fs.unlinkSync(tempFile);
      } catch (cleanupError) {
        console.warn('清理临时文件失败:', cleanupError.message);
      }

      if (error) {
        console.error('备用打印方法也失败:', error.message);
        console.log('提示：请检查打印机名称是否正确，或尝试使用默认打印机');
        resolve(false);
      } else {
        console.log(`✓ 系统打印成功（备用方法） - ${timestamp}`);
        resolve(true);
      }
    });
  }

  // 开始定时打印
  startTimedPrinting(intervalSeconds = 30, useDefaultPrinter = true) {
    this.intervalTime = intervalSeconds * 1000;

    console.log(`开始定时打印，间隔: ${intervalSeconds}秒`);
    console.log(`使用打印机: ${useDefaultPrinter ? '默认打印机' : this.selectedPrinter || '未选择'}`);

    // 立即打印一次
    if (useDefaultPrinter) {
      this.printToDefault();
    } else {
      this.printTimestampSystem();
    }

    // 设置定时器
    this.printInterval = setInterval(async () => {
      if (useDefaultPrinter) {
        await this.printToDefault();
      } else {
        await this.printTimestampSystem();
      }
    }, this.intervalTime);
  }

  // 停止定时打印
  stopTimedPrinting() {
    if (this.printInterval) {
      clearInterval(this.printInterval);
      this.printInterval = null;
      console.log('已停止定时打印');
    }
  }

  // 测试打印机连接
  async testPrinter(useDefaultPrinter = true) {
    console.log('正在测试打印机连接...');

    if (useDefaultPrinter) {
      return await this.printToDefault();
    } else {
      if (!this.selectedPrinter) {
        console.error('未选择系统打印机');
        return false;
      }
      return await this.printTimestampSystem();
    }
  }
}

module.exports = TimestampPrinter;
