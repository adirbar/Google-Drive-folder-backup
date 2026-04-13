/**
 * Created by adir bartov using Gemini.
 * DISCLAIMER: No warranty is provided. Use is at the user's own discretion and for legal purposes only.
 */

// Variable Definitions
const SOURCE_FOLDER_ID = '{ID1}'; // Source folder ID
const DESTINATION_FOLDER_ID = '{ID2}'; // Destination folder ID
const RECIPIENT_EMAIL = 'your_email@example.com'; // Your email address

function syncFolder() {
  const sourceFolder = DriveApp.getFolderById(SOURCE_FOLDER_ID);
  const destinationFolder = DriveApp.getFolderById(DESTINATION_FOLDER_ID);
  
  let copiedItems = [];

  // Call the synchronization function
  syncRecursive(sourceFolder, destinationFolder, copiedItems);

  // Generate current file tree
  const fileTree = generateFileTree(destinationFolder);

  // Generate email content
  const subject = `Daily Backup Report: ${new Date().toLocaleDateString()}`;
  const body = `Hello,

The automated backup system has completed successfully.

Actions performed:
${copiedItems.length > 0 ? copiedItems.join('\n') : 'No new files or folders to copy were found.'}

Current file tree in the backup folder:
${fileTree}

Best regards,
Automated Backup System`;

  // Send the email
  GmailApp.sendEmail(RECIPIENT_EMAIL, subject, body);
}

function syncRecursive(sourceFolder, destinationFolder, copiedItems) {
  // Synchronize files
  const sourceFiles = sourceFolder.getFiles();
  while (sourceFiles.hasNext()) {
    const sourceFile = sourceFiles.next();
    const fileName = sourceFile.getName();
    
    // Search for existing file in the destination folder
    const destinationFiles = destinationFolder.getFilesByName(fileName);
    
    if (!destinationFiles.hasNext()) {
      // File does not exist in destination, copy it
      sourceFile.makeCopy(destinationFolder);
      copiedItems.push(`  Copied new file: ${fileName}`);
    } else {
      // File exists, check last updated date
      const destinationFile = destinationFiles.next();
      if (sourceFile.getLastUpdated().getTime() > destinationFile.getLastUpdated().getTime()) {
        // Source file is newer, trash the old one and copy the new one
        destinationFile.setTrashed(true);
        sourceFile.makeCopy(destinationFolder);
        copiedItems.push(`  Updated file: ${fileName}`);
      }
    }
  }

  // Synchronize subfolders
  const sourceSubfolders = sourceFolder.getFolders();
  while (sourceSubfolders.hasNext()) {
    const sourceSubfolder = sourceSubfolders.next();
    const subfolderName = sourceSubfolder.getName();
    
    // Search for existing folder in the destination
    let destinationSubfolder;
    const existingFolders = destinationFolder.getFoldersByName(subfolderName);
    if (existingFolders.hasNext()) {
      destinationSubfolder = existingFolders.next();
    } else {
      // Folder does not exist, create it
      destinationSubfolder = destinationFolder.createFolder(subfolderName);
      copiedItems.push(`New folder: ${subfolderName}`);
    }
    
    // Recursive call to synchronize folder contents
    syncRecursive(sourceSubfolder, destinationSubfolder, copiedItems);
  }
}

function generateFileTree(folder, prefix = '', isLast = true) {
  let output = '';
  const folders = folder.getFolders();
  const files = folder.getFiles();
  
  // Convert objects to arrays
  const folderList = [];
  while (folders.hasNext()) {
    folderList.push(folders.next());
  }

  const fileList = [];
  while (files.hasNext()) {
    fileList.push(files.next());
  }

  const allItems = folderList.concat(fileList);
  
  for (let i = 0; i < allItems.length; i++) {
    const item = allItems[i];
    const isLastItem = i === allItems.length - 1;
    output += `${prefix}${isLastItem ? '└── ' : '├── '}${item.getName()}\n`;
    // Check if the object is a folder before recursive call
    if (item.getMimeType() === MimeType.FOLDER) {
      output += generateFileTree(item, prefix + (isLastItem ? '    ' : '│   '), true);
    }
  }
  return output;
}
